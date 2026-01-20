# Range Query System - 3 Endpoints on Bare Machines

## Problem

Design a system with **3 endpoints** supporting **range queries** using only bare machines and disks.

**Endpoints**:

1. `POST /write` - Write key-value
2. `GET /query?key=X` - Point query
3. `GET /range?start=X&end=Y` - Range query

---

## Requirements

**Scale**:

- 10,000 writes/sec
- 1,000 point queries/sec
- 100 range queries/sec
- Range size: 1-10,000 keys

**Performance**:

- Write: < 10ms (p99)
- Point query: < 5ms (p99)
- Range query: < 100ms for 1000 keys

**Durability**: No data loss

---

## Version 0: Sorted Array

### Design

Store in sorted array, binary search for queries.

```python
class RangeSystem:
    def __init__(self):
        self.data = []  # Sorted (key, value) pairs

    def write(self, key, value):
        # Binary search + insert: O(n)
        idx = bisect.bisect_left([k for k, v in self.data], key)
        self.data.insert(idx, (key, value))

    def point_query(self, key):
        # Binary search: O(log n)
        idx = bisect.bisect_left([k for k, v in self.data], key)
        if idx < len(self.data) and self.data[idx][0] == key:
            return self.data[idx][1]
        return None

    def range_query(self, start, end):
        # Binary search + scan: O(log n + k)
        start_idx = bisect.bisect_left([k for k, v in self.data], start)
        results = []
        for i in range(start_idx, len(self.data)):
            if self.data[i][0] > end:
                break
            results.append(self.data[i])
        return results
```

### Problems

❌ Slow writes: O(n) insertion
❌ Must fit in memory
❌ No durability

---

## Iteration 1: LSM Tree

### Concept

**LSM Tree** (Log-Structured Merge Tree):

- Fast writes: Append to log + in-memory tree
- Reads: Check memory, then disk files
- Background: Merge disk files

```
Writes → [WAL] → [MemTable (in-memory)]
                      ↓ (when full)
                 [SSTable 0] (disk, immutable)
                 [SSTable 1]
                      ↓ (compaction)
                 [Merged SSTable]
```

### Implementation

```python
class LSMTree:
    def __init__(self, data_dir):
        self.wal = WriteAheadLog(f"{data_dir}/wal.log")
        self.memtable = SortedDict()  # In-memory
        self.sstables = []  # Disk files
        self.memtable_limit = 1_000_000

    def write(self, key, value):
        # 1. WAL (durability)
        self.wal.append(key, value)
        self.wal.fsync()

        # 2. MemTable (fast)
        self.memtable[key] = value

        # 3. Flush if full
        if len(self.memtable) >= self.memtable_limit:
            self._flush_memtable()

        return "ok"

    def point_query(self, key):
        # Check MemTable
        if key in self.memtable:
            return self.memtable[key]

        # Check SSTables (newest first)
        for sstable in reversed(self.sstables):
            value = sstable.get(key)
            if value:
                return value

        return None

    def range_query(self, start, end):
        results = {}

        # Scan MemTable
        for k, v in self.memtable.items():
            if start <= k <= end:
                results[k] = v

        # Scan SSTables
        for sstable in self.sstables:
            for k, v in sstable.range_scan(start, end):
                if k not in results:
                    results[k] = v

        return sorted(results.items())

    def _flush_memtable(self):
        # Write MemTable to SSTable
        sstable = SSTable.create(self.memtable)
        self.sstables.append(sstable)
        self.memtable.clear()
        self.wal.truncate()
```

### SSTable (Sorted String Table)

```python
class SSTable:
    def __init__(self, file_path):
        self.file_path = file_path
        self.index = {}  # key → offset
        self.min_key = None
        self.max_key = None

    @staticmethod
    def create(memtable):
        # Write sorted data to file
        with open(file_path, 'wb') as f:
            for key, value in sorted(memtable.items()):
                offset = f.tell()
                index[key] = offset
                f.write(serialize(key, value))

        # Save index
        save_index(index)
        return SSTable(file_path)

    def get(self, key):
        # Check bounds
        if key < self.min_key or key > self.max_key:
            return None

        # Check index
        if key not in self.index:
            return None

        # Read from file
        offset = self.index[key]
        return read_at_offset(self.file_path, offset)

    def range_scan(self, start, end):
        # Find keys in range
        for key in self.index:
            if start <= key <= end:
                yield key, self.get(key)
```

### Benefits

✅ Fast writes: ~1ms (WAL + MemTable)
✅ Durable: WAL ensures no loss
✅ Scalable: Handles large datasets

### Problems

❌ Read amplification: Check multiple SSTables
❌ Single machine limit

---

## Iteration 2: Range Partitioning

### Concept

Split key space across machines.

```
Router
  ↓
Node 1: keys 0-999,999
Node 2: keys 1M-1,999,999
Node 3: keys 2M-2,999,999
```

### Implementation

```python
class PartitionRouter:
    def __init__(self, partitions):
        # partitions = [(0, 999999, "node1:8080"), ...]
        self.partitions = sorted(partitions)

    def route_write(self, key, value):
        node = self._find_node(key)
        return requests.post(f"http://{node}/write",
                           json={'key': key, 'value': value})

    def route_point_query(self, key):
        node = self._find_node(key)
        return requests.get(f"http://{node}/query?key={key}")

    def route_range_query(self, start, end):
        # Find overlapping nodes
        nodes = self._find_overlapping_nodes(start, end)

        # Query in parallel
        results = []
        with ThreadPoolExecutor() as executor:
            futures = [
                executor.submit(self._query_node, node, start, end)
                for node in nodes
            ]
            for future in futures:
                results.extend(future.result())

        return sorted(results, key=lambda x: x['key'])

    def _find_node(self, key):
        for start, end, node in self.partitions:
            if start <= key <= end:
                return node

    def _find_overlapping_nodes(self, start, end):
        nodes = []
        for part_start, part_end, node in self.partitions:
            if part_start <= end and part_end >= start:
                nodes.append((node,
                            max(start, part_start),
                            min(end, part_end)))
        return nodes
```

### Benefits

✅ Horizontal scaling
✅ Parallel range queries

### Problems

❌ No replication (data loss on failure)
❌ Hotspots (popular ranges)

---

## Iteration 3: Replication

### Concept

Each partition: 1 primary + 2 replicas

```
Partition 1:
  Primary ← writes
    ↓ (async replication)
  Replica 1 ← reads
  Replica 2 ← reads
```

### Implementation

```python
class ReplicatedPartition:
    def __init__(self, primary, replicas):
        self.primary = primary
        self.replicas = replicas

    def write(self, key, value):
        # Write to primary
        result = requests.post(f"http://{self.primary}/write",
                             json={'key': key, 'value': value})
        # Primary replicates async
        return result

    def read(self, key):
        # Read from any replica (load balance)
        nodes = self.replicas + [self.primary]
        random.shuffle(nodes)

        for node in nodes:
            try:
                return requests.get(f"http://{node}/query?key={key}")
            except:
                continue  # Try next
```

---

## Complete Architecture

```
[Load Balancer]
      ↓
[Partition Router]
      ↓
┌─────────────┬─────────────┬─────────────┐
│ Partition 1 │ Partition 2 │ Partition 3 │
│ keys 0-999K │ keys 1M-2M  │ keys 2M-3M  │
│             │             │             │
│ [Primary]   │ [Primary]   │ [Primary]   │
│   LSM Tree  │   LSM Tree  │   LSM Tree  │
│     ↓       │     ↓       │     ↓       │
│ [Replica 1] │ [Replica 1] │ [Replica 1] │
│ [Replica 2] │ [Replica 2] │ [Replica 2] │
└─────────────┴─────────────┴─────────────┘
```

### Data Flow

**Write**:

```
1. Client → Router
2. Router finds partition
3. Forward to primary
4. Primary: WAL → MemTable
5. Primary replicates async
6. Return success
Time: ~1-2ms
```

**Point Query**:

```
1. Client → Router
2. Router finds partition
3. Forward to replica (load balance)
4. Replica: Check MemTable → SSTables
5. Return value
Time: ~5-10ms
```

**Range Query**:

```
1. Client → Router
2. Router finds overlapping partitions
3. Query all in parallel
4. Merge results
5. Return sorted
Time: ~50-100ms (1000 keys)
```

---

## Capacity Estimation

**Requirements**:

- 10K writes/sec
- 1 year retention

**Storage**:

```
10K writes/sec × 86,400 sec/day × 365 days = 315B records
At 1 KB each = 315 TB
With compression (5x) = 63 TB
```

**Machines**:

```
Per machine: 10 TB storage
Machines needed: 63 TB / 10 TB = 7 machines
With 3x replication: 7 × 3 = 21 machines
```

**Partitions**:

```
7 partitions (one per machine)
Each partition: 3 replicas
Total: 21 nodes
```

---

## Key Concepts

### LSM Tree

- **Fast writes**: WAL + MemTable
- **Durable**: WAL with fsync
- **Scalable**: Flush to disk

### Range Partitioning

- **Split key space**: Distribute load
- **Parallel queries**: Query multiple nodes

### Replication

- **High availability**: Survive failures
- **Read scaling**: Distribute reads

### SSTables

- **Immutable**: No in-place updates
- **Sorted**: Enable range scans
- **Indexed**: Fast point lookups

---

## Interview Tips

**Start simple**: Sorted array
**Identify problems**: Slow writes, no durability
**Propose LSM**: Fast writes, durable
**Add distribution**: Scale beyond one machine
**Add replication**: High availability

**Key points**:

- LSM separates write/read paths
- Range partitioning for scale
- Replication for availability
- Trade-offs: Write amplification, read amplification

---

_This design is similar to Cassandra, RocksDB, LevelDB!_
