# On-Disk Database Design - Part 1: Basics to WAL + B-Tree

## What is an On-Disk Database?

An **on-disk database** stores data persistently on disk (HDD/SSD) rather than in memory. Data survives crashes and restarts.

**Key Characteristics**:

- **Persistent**: Survives crashes
- **Durable**: Writes saved to disk
- **Scalable**: Stores more than RAM
- **Slower**: Disk I/O is 100,000x slower than RAM

**Examples**: MySQL, PostgreSQL, MongoDB, Cassandra

---

## Version 0: Basic Key-Value Store

### Requirements

**Functional**:

- Store/retrieve key-value pairs
- Persist to disk

**Non-Functional**:

- 1000 writes/sec
- 10,000 reads/sec
- Survive crashes

### Design

```python
class SimpleDB:
    def __init__(self, file_path):
        self.data = {}  # In-memory hash map
        self.file_path = file_path
        self.load_from_disk()

    def put(self, key, value):
        self.data[key] = value
        self.save_to_disk()  # Write entire DB!

    def get(self, key):
        return self.data.get(key)

    def save_to_disk(self):
        with open(self.file_path, 'w') as f:
            json.dump(self.data, f)
```

### Problems

❌ **Slow writes**: Rewrites entire database
❌ **Data loss**: Crash during write corrupts file
❌ **Memory limit**: Must fit in RAM
❌ **No recovery**: Can't recover from crashes

---

## Iteration 1: Append-Only Log

### Improvement

**Append writes** instead of rewriting entire file.

```python
class LogDB:
    def __init__(self, log_path):
        self.log_file = open(log_path, 'a+b')
        self.index = {}  # key → file offset
        self.rebuild_index()

    def put(self, key, value):
        # Append to log (fast!)
        entry = json.dumps({'key': key, 'value': value}).encode() + b'\n'
        offset = self.log_file.tell()
        self.log_file.write(entry)
        self.log_file.flush()

        # Update index
        self.index[key] = offset

    def get(self, key):
        if key not in self.index:
            return None

        # Seek and read
        self.log_file.seek(self.index[key])
        line = self.log_file.readline()
        entry = json.loads(line.decode())
        return entry['value']
```

### Benefits

✅ Fast writes (sequential I/O)
✅ Crash recovery (rebuild index)

### Problems

❌ Log grows forever
❌ Slow startup (scan entire log)
❌ Wasted space (old entries)

---

## Iteration 2: Compaction + Segments

### Improvements

1. **Segments**: Split log into files
2. **Compaction**: Merge segments, remove old entries
3. **Bloom Filters**: Skip segments quickly

### Compaction

```
Before: [Seg1: user:1=A, user:1=B] [Seg2: user:1=C, user:2=D]
After:  [Merged: user:1=C, user:2=D]
```

### Bloom Filter

Probabilistic data structure:

- Says "NO" → Definitely not in set
- Says "YES" → Might be in set

```python
class BloomFilter:
    def __init__(self, size=10000):
        self.bit_array = [False] * size

    def add(self, key):
        for i in range(3):  # 3 hash functions
            idx = hash(f"{key}:{i}") % self.size
            self.bit_array[idx] = True

    def contains(self, key):
        for i in range(3):
            idx = hash(f"{key}:{i}") % self.size
            if not self.bit_array[idx]:
                return False  # Definitely not in set
        return True  # Might be in set
```

### Benefits

✅ Bounded disk usage
✅ Faster reads (fewer segments)

### Problems

❌ Still slow reads (multiple seeks)
❌ No durability guarantee
❌ No range queries

---

## Iteration 3: WAL + B-Tree

### Major Redesign

**Use different structures**:

- **WAL**: For durability (sequential writes)
- **B-Tree**: For reads (efficient seeks)

### Write-Ahead Log (WAL)

**Purpose**: Durability without slow writes

```
Write Flow:
1. Write to WAL (sequential, fast)
2. Acknowledge client
3. Apply to B-tree later
4. If crash: Replay WAL
```

### B-Tree

**What**: Balanced tree optimized for disk

```
Properties:
- Each node = one disk page (4 KB)
- Multiple keys per node
- All leaves at same depth
- Supports range queries

Example:
        [50]
       /    \
   [25,35]  [75,85]
   /  |  \  /  |  \
 [10][30][40][60][80][90]

Search 30: 3 disk reads (root → internal → leaf)
```

### Implementation

```python
class BTreeDB:
    def __init__(self, data_dir):
        self.wal = WriteAheadLog(f"{data_dir}/wal.log")
        self.btree = BTree(f"{data_dir}/btree.db")

    def put(self, key, value):
        # 1. Write to WAL (durability)
        self.wal.append({'op': 'PUT', 'key': key, 'value': value})
        self.wal.flush()  # fsync to disk

        # 2. Update B-tree
        self.btree.insert(key, value)

        # 3. Checkpoint periodically
        if self.wal.size() > 10_000_000:  # 10 MB
            self.checkpoint()

    def get(self, key):
        return self.btree.search(key)

    def range_query(self, start, end):
        return self.btree.range_search(start, end)

    def checkpoint(self):
        self.btree.flush()  # Write B-tree to disk
        self.wal.truncate()  # Clear WAL

    def recover(self):
        # Replay WAL after crash
        for entry in self.wal.read_all():
            if entry['op'] == 'PUT':
                self.btree.insert(entry['key'], entry['value'])
        self.checkpoint()
```

### How It Works

**Write**:

```
1. Append to WAL (~1ms)
2. fsync() to disk
3. Return success
4. Update B-tree in background

Fast + Durable!
```

**Read**:

```
1. Search B-tree from root
2. Descend to leaf
3. Return value

For 1M keys, B-tree height = 3
3 disk reads = ~30ms
```

**Crash Recovery**:

```
1. On restart, check WAL
2. Replay all entries
3. Checkpoint
4. Ready

Recovery time: ~1 second for 10 MB WAL
```

### Benefits

✅ **Durability**: WAL guarantees no data loss
✅ **Fast writes**: Sequential WAL
✅ **Fast reads**: B-tree minimizes seeks
✅ **Range queries**: B-tree supports ordering
✅ **Crash recovery**: Replay WAL

### Remaining Problems

❌ Single machine limit
❌ No concurrency (one operation at a time)
❌ No transactions (atomic multi-key ops)

---

## Key Concepts Summary

### Append-Only Log

- **Fast writes**: Sequential I/O
- **Simple recovery**: Scan log
- **Problem**: Grows forever

### Compaction

- **Merge segments**: Remove old entries
- **Save space**: Keep only latest values
- **Background process**: Don't block writes

### Bloom Filter

- **Probabilistic**: "Definitely not" or "might be"
- **Space efficient**: Few KB for millions of keys
- **Use case**: Skip segments without key

### Write-Ahead Log (WAL)

- **Durability**: Write before applying
- **Fast**: Sequential writes
- **Recovery**: Replay on crash

### B-Tree

- **Balanced**: All leaves at same depth
- **Disk-optimized**: Node = disk page
- **Range queries**: Ordered traversal
- **Efficient**: O(log n) operations

---

## Interview Tips

**When discussing**:

1. Start simple (append-only log)
2. Identify problems (grows forever)
3. Propose solutions (compaction)
4. Explain trade-offs (complexity vs efficiency)
5. Build incrementally (WAL + B-tree)

**Key points**:

- Sequential I/O is fast
- Random I/O is slow
- Durability requires fsync()
- B-trees minimize disk seeks
- WAL separates durability from performance

---

_Continue to Part 2 for Concurrency, Transactions, and Distributed Design_
