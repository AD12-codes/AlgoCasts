# On-Disk Database Design - Part 2: Concurrency, Transactions & Distribution

## Iteration 4: Concurrency Control + Transactions

### Problem

Current design:

- Only one operation at a time
- No atomic multi-key operations
- Readers block writers

### Concept: MVCC (Multi-Version Concurrency Control)

**Key Idea**: Keep multiple versions of each value with timestamps.

```
Traditional Locking:
Writer locks → Readers wait → Unlock
Problem: Readers blocked

MVCC:
Writer creates new version
Readers see old version
No blocking!
```

**How it works**:

```
Time  Transaction  Action              Versions
t1    Tx1         BEGIN               -
t2    Tx1         SET user:1 = "A"    user:1@t2 = "A"
t3    Tx2         BEGIN               -
t4    Tx2         GET user:1          Reads user:1@t2 = "A"
t5    Tx1         SET user:1 = "B"    user:1@t5 = "B"
t6    Tx2         GET user:1          Still reads "A" (snapshot)
t7    Tx1         COMMIT              user:1@t5 visible to new txs
t8    Tx3         GET user:1          Reads "B"
```

### Implementation

```python
class MVCCDatabase:
    def __init__(self, data_dir):
        self.wal = WriteAheadLog(f"{data_dir}/wal.log")
        self.btree = BTree(f"{data_dir}/btree.db")
        self.version_counter = AtomicCounter()
        self.active_transactions = {}
        self.lock = threading.RLock()

    def begin_transaction(self):
        """Start new transaction"""
        tx_id = self.version_counter.increment()
        snapshot_version = self.version_counter.get()

        tx = Transaction(
            tx_id=tx_id,
            snapshot_version=snapshot_version,
            db=self
        )

        with self.lock:
            self.active_transactions[tx_id] = tx

        return tx

    def put_versioned(self, key, value, tx_id):
        """Write with version"""
        version = self.version_counter.get()

        # Write to WAL
        self.wal.append({
            'op': 'PUT',
            'key': key,
            'value': value,
            'version': version,
            'tx_id': tx_id
        })
        self.wal.flush()

        # Store with version
        versioned_key = f"{key}@{version}"
        self.btree.insert(versioned_key, {
            'value': value,
            'version': version,
            'tx_id': tx_id
        })

    def get_versioned(self, key, snapshot_version):
        """Read at specific snapshot"""
        # Find latest version <= snapshot_version
        versions = self.btree.range_search(
            f"{key}@0",
            f"{key}@{snapshot_version}"
        )

        if not versions:
            return None

        # Return latest visible version
        latest = versions[-1]
        return latest['value']


class Transaction:
    def __init__(self, tx_id, snapshot_version, db):
        self.tx_id = tx_id
        self.snapshot_version = snapshot_version
        self.db = db
        self.write_set = {}  # Local writes
        self.read_set = set()  # Keys read
        self.state = 'ACTIVE'

    def get(self, key):
        """Read with snapshot isolation"""
        # Check local writes first
        if key in self.write_set:
            return self.write_set[key]

        # Read from database at snapshot
        value = self.db.get_versioned(key, self.snapshot_version)
        self.read_set.add(key)
        return value

    def put(self, key, value):
        """Write to local buffer"""
        self.write_set[key] = value

    def commit(self):
        """Commit transaction"""
        # Validate (check for conflicts)
        if not self.validate():
            self.abort()
            raise TransactionAborted("Conflict detected")

        # Write all changes
        for key, value in self.write_set.items():
            self.db.put_versioned(key, value, self.tx_id)

        self.state = 'COMMITTED'
        del self.db.active_transactions[self.tx_id]

    def abort(self):
        """Abort transaction"""
        self.write_set.clear()
        self.state = 'ABORTED'
        del self.db.active_transactions[self.tx_id]

    def validate(self):
        """Check for conflicts"""
        # Optimistic concurrency control
        for key in self.read_set:
            current_version = self.db.get_latest_version(key)
            if current_version > self.snapshot_version:
                return False  # Conflict!
        return True
```

### Transaction Example

```python
# Example: Transfer money
db = MVCCDatabase("/data")

# Transaction 1: Transfer $100 from Alice to Bob
tx1 = db.begin_transaction()
alice_balance = tx1.get("balance:alice")  # 1000
bob_balance = tx1.get("balance:bob")      # 500

tx1.put("balance:alice", alice_balance - 100)  # 900
tx1.put("balance:bob", bob_balance + 100)      # 600
tx1.commit()  # Atomic!

# Transaction 2: Concurrent read
tx2 = db.begin_transaction()
alice = tx2.get("balance:alice")  # Sees consistent snapshot
bob = tx2.get("balance:bob")      # Either both old or both new
```

### Concept: Isolation Levels

**Read Uncommitted**:

```
Can read uncommitted changes (dirty reads)
Fastest, least safe
```

**Read Committed**:

```
Only read committed changes
No dirty reads
```

**Repeatable Read**:

```
Same read returns same value within transaction
No phantom reads
```

**Serializable**:

```
Transactions appear to execute serially
Strongest isolation
```

### Benefits

✅ **Concurrent reads/writes**: No blocking
✅ **ACID transactions**: Atomic, consistent, isolated, durable
✅ **Snapshot isolation**: Consistent reads
✅ **Optimistic concurrency**: No locks for reads

### Remaining Problems

❌ **Single machine**: Can't scale beyond one server
❌ **No high availability**: Single point of failure
❌ **Limited throughput**: One machine's limits

---

## Iteration 5: Replication + Partitioning

### Concept: Replication

**Purpose**: High availability and read scaling

**Primary-Replica**:

```
[Primary] ← Writes
    ↓ (replication)
[Replica 1] ← Reads
[Replica 2] ← Reads
[Replica 3] ← Reads
```

### Implementation

```python
class ReplicatedDatabase:
    def __init__(self, role, replicas=[]):
        self.role = role  # 'primary' or 'replica'
        self.db = MVCCDatabase("/data")
        self.replicas = replicas  # List of replica addresses
        self.replication_log = ReplicationLog()

    def put(self, key, value):
        """Write (primary only)"""
        if self.role != 'primary':
            raise Exception("Writes only on primary")

        # Write locally
        self.db.put(key, value)

        # Replicate asynchronously
        self.replicate_async(key, value)

    def get(self, key):
        """Read (any node)"""
        return self.db.get(key)

    def replicate_async(self, key, value):
        """Send to replicas"""
        entry = {
            'key': key,
            'value': value,
            'timestamp': time.time()
        }

        # Add to replication queue
        self.replication_log.append(entry)

        # Background thread sends to replicas
        threading.Thread(
            target=self._send_to_replicas,
            args=(entry,)
        ).start()

    def _send_to_replicas(self, entry):
        """Send entry to all replicas"""
        for replica_addr in self.replicas:
            try:
                requests.post(
                    f"http://{replica_addr}/replicate",
                    json=entry,
                    timeout=5
                )
            except Exception as e:
                # Log error, retry later
                logger.error(f"Replication failed: {e}")

    def apply_replication(self, entry):
        """Apply replicated write (replica only)"""
        if self.role != 'replica':
            return

        self.db.put(entry['key'], entry['value'])
```

### Concept: Partitioning (Sharding)

**Purpose**: Scale beyond single machine

**Hash-based partitioning**:

```
partition = hash(key) % num_partitions

Example: 4 partitions
user:1 → hash=5 → 5%4=1 → Partition 1
user:2 → hash=7 → 7%4=3 → Partition 3
user:3 → hash=8 → 8%4=0 → Partition 0
```

### Implementation

```python
class PartitionedDatabase:
    def __init__(self, num_partitions):
        self.num_partitions = num_partitions
        self.partitions = {}  # partition_id → database

        # Create partition databases
        for i in range(num_partitions):
            self.partitions[i] = ReplicatedDatabase(
                role='primary',
                replicas=[]
            )

    def get_partition(self, key):
        """Determine partition for key"""
        hash_val = hash(key)
        partition_id = hash_val % self.num_partitions
        return self.partitions[partition_id]

    def put(self, key, value):
        """Route to correct partition"""
        partition = self.get_partition(key)
        partition.put(key, value)

    def get(self, key):
        """Route to correct partition"""
        partition = self.get_partition(key)
        return partition.get(key)

    def range_query(self, start_key, end_key):
        """Query across partitions"""
        results = []

        # Query all partitions
        for partition in self.partitions.values():
            partition_results = partition.range_query(start_key, end_key)
            results.extend(partition_results)

        # Merge and sort
        results.sort(key=lambda x: x[0])
        return results
```

### Full Architecture

```
[Clients]
    ↓
[Load Balancer]
    ↓
[Partition Router]
    ↓
┌─────────────┬─────────────┬─────────────┬─────────────┐
│ Partition 0 │ Partition 1 │ Partition 2 │ Partition 3 │
│  [Primary]  │  [Primary]  │  [Primary]  │  [Primary]  │
│     ↓       │     ↓       │     ↓       │     ↓       │
│ [Replica 1] │ [Replica 1] │ [Replica 1] │ [Replica 1] │
│ [Replica 2] │ [Replica 2] │ [Replica 2] │ [Replica 2] │
└─────────────┴─────────────┴─────────────┴─────────────┘
```

### Capacity Estimation

```
Requirements:
- 100,000 writes/sec
- 1,000,000 reads/sec
- 10 TB data

Single machine capacity:
- 10,000 writes/sec
- 50,000 reads/sec
- 2 TB storage

Partitions needed:
- Writes: 100,000 / 10,000 = 10 partitions
- Reads: 1,000,000 / 50,000 = 20 partitions
- Storage: 10 TB / 2 TB = 5 partitions

Choose: 20 partitions (for read capacity)

With 3x replication:
- Total nodes: 20 × 3 = 60 nodes
- Each partition: 1 primary + 2 replicas
```

### Benefits

✅ **Scalability**: Add more partitions
✅ **High availability**: Replicas handle failures
✅ **Read scaling**: Distribute reads across replicas
✅ **Fault tolerance**: No single point of failure

### Trade-offs

⚠️ **Complexity**: Distributed systems are hard
⚠️ **Consistency**: Replication lag
⚠️ **Cross-partition queries**: Expensive
⚠️ **Rebalancing**: Moving data between partitions

---

## Complete System Design

### Final Architecture

```
┌─────────────────────────────────────────────────┐
│                   Clients                        │
└────────────────────┬────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────┐
│              Load Balancer (ALB)                 │
└────────────────────┬────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────┐
│         Partition Router (Consistent Hash)       │
└────────────────────┬────────────────────────────┘
                     ↓
        ┌────────────┴────────────┐
        ↓                         ↓
┌──────────────┐          ┌──────────────┐
│ Partition 0  │   ...    │ Partition N  │
│              │          │              │
│ [Primary DB] │          │ [Primary DB] │
│   - WAL      │          │   - WAL      │
│   - B-Tree   │          │   - B-Tree   │
│   - MVCC     │          │   - MVCC     │
│      ↓       │          │      ↓       │
│ [Replica 1]  │          │ [Replica 1]  │
│ [Replica 2]  │          │ [Replica 2]  │
└──────────────┘          └──────────────┘
```

### Data Flow

**Write Path**:

```
1. Client sends PUT request
2. Load balancer routes to router
3. Router calculates partition: hash(key) % N
4. Router sends to primary of that partition
5. Primary:
   a. Writes to WAL (durability)
   b. Updates B-tree (MVCC version)
   c. Returns success
   d. Replicates to replicas async
6. Response to client
```

**Read Path**:

```
1. Client sends GET request
2. Load balancer routes to router
3. Router calculates partition
4. Router sends to any replica (load balancing)
5. Replica:
   a. Searches B-tree
   b. Returns value at snapshot version
6. Response to client
```

**Transaction Path**:

```
1. Client begins transaction
2. All operations go to same partition (single-partition tx)
3. Transaction maintains snapshot version
4. On commit:
   a. Validate (no conflicts)
   b. Write all changes to WAL
   c. Update B-tree
   d. Replicate
5. Response to client
```

### Failure Handling

**Primary Failure**:

```
1. Replica detects primary down (heartbeat)
2. Replicas elect new primary (Raft/Paxos)
3. New primary takes over writes
4. Update router with new primary address
5. Downtime: ~30 seconds
```

**Replica Failure**:

```
1. Primary detects replica down
2. Remove from read pool
3. Continue serving from other replicas
4. When replica recovers:
   a. Catch up from replication log
   b. Rejoin read pool
```

**Network Partition**:

```
1. Partition splits cluster
2. Use quorum: majority must agree
3. Minority partition rejects writes
4. Majority partition continues
5. When partition heals: reconcile
```

### Monitoring

**Key Metrics**:

```
- Write latency (p50, p95, p99)
- Read latency (p50, p95, p99)
- Throughput (writes/sec, reads/sec)
- Replication lag (seconds behind primary)
- Disk usage (% full)
- Cache hit rate (%)
- Transaction abort rate (%)
```

**Alerts**:

```
- Replication lag > 5 seconds
- Disk usage > 80%
- Write latency p99 > 100ms
- Transaction abort rate > 5%
- Primary unreachable
```

---

## Interview Discussion Points

### When Asked About Trade-offs

**WAL vs Direct B-Tree Writes**:

```
WAL:
+ Fast (sequential writes)
+ Durable (fsync guarantees)
- Extra write (write twice)
- Recovery time (replay WAL)

Direct:
+ Simple (one write)
- Slow (random writes)
- Hard to make durable
```

**MVCC vs Locking**:

```
MVCC:
+ No read blocking
+ Better concurrency
- More storage (multiple versions)
- Garbage collection needed

Locking:
+ Simple
+ Less storage
- Readers block writers
- Lower concurrency
```

**Replication: Sync vs Async**:

```
Synchronous:
+ Strong consistency
+ No data loss
- Higher latency
- Lower availability

Asynchronous:
+ Low latency
+ High availability
- Eventual consistency
- Potential data loss
```

### When Asked About Scale

**Vertical Scaling Limits**:

```
Single machine maxes out at:
- ~10,000 writes/sec
- ~50,000 reads/sec
- ~10 TB storage

Beyond this: Must partition
```

**Horizontal Scaling**:

```
Add partitions:
- 10 partitions = 10x capacity
- 100 partitions = 100x capacity

Challenges:
- Cross-partition queries
- Rebalancing
- Hotspots
```

### When Asked About Consistency

**Consistency Levels**:

```
Strong (Synchronous replication):
- Read from primary
- Always latest value
- Higher latency

Eventual (Asynchronous replication):
- Read from any replica
- Might be stale
- Lower latency

Tunable (Quorum):
- R + W > N ensures consistency
- Example: N=3, R=2, W=2
```

---

## Summary

### Evolution

1. **Basic**: Hash map + file
2. **Log**: Append-only log
3. **Compaction**: Segments + merge
4. **WAL + B-Tree**: Durability + efficiency
5. **MVCC**: Concurrency + transactions
6. **Distributed**: Replication + partitioning

### Key Concepts

- **Append-only log**: Fast writes
- **B-tree**: Efficient reads
- **WAL**: Durability
- **MVCC**: Concurrency without locks
- **Replication**: High availability
- **Partitioning**: Horizontal scaling

### AWS Equivalent

This design is similar to:

- **Amazon Aurora**: MySQL/PostgreSQL compatible
- **DynamoDB**: Managed NoSQL
- **RDS**: Managed relational database

---

_This completes the on-disk database design from first principles!_
