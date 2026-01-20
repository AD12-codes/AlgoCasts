# Complete On-Disk Database System Design

## Overview

This document presents a complete system design for an **on-disk database** built from first principles, progressing through 5 iterations from basic to production-ready distributed system.

**Files**:

- **[08a-on-disk-database-basic.md](./08a-on-disk-database-basic.md)** - Iterations 0-3 (Basic to WAL + B-Tree)
- **[08b-on-disk-database-advanced.md](./08b-on-disk-database-advanced.md)** - Iterations 4-5 (Concurrency to Distribution)

---

## What is an On-Disk Database?

A database that stores data **persistently on disk** (HDD/SSD) rather than in memory.

**Key Properties**:

- **Persistent**: Survives crashes and restarts
- **Durable**: Writes are saved to disk (not lost on power failure)
- **Scalable**: Can store more data than available RAM
- **Slower**: Disk I/O is 100,000x slower than memory

**Examples**: MySQL, PostgreSQL, MongoDB, Cassandra, SQLite

---

## Design Evolution Summary

### Iteration 0: Basic Key-Value Store

**Design**: In-memory hash map + save entire file on each write

**Problems**:

- ❌ Slow writes (rewrite entire DB)
- ❌ Data corruption on crash
- ❌ Must fit in RAM
- ❌ No recovery

**Key Learning**: Never rewrite entire database on each write

---

### Iteration 1: Append-Only Log

**Design**: Append writes to log file, maintain in-memory index

**Improvements**:

- ✅ Fast writes (sequential I/O)
- ✅ Crash recovery (rebuild index from log)

**Problems**:

- ❌ Log grows forever
- ❌ Slow startup (scan entire log)
- ❌ Wasted space

**Key Learning**: Appending is fast, but need compaction

---

### Iteration 2: Compaction + Segments

**Design**: Split log into segments, merge old segments, use Bloom filters

**Improvements**:

- ✅ Bounded disk usage (compaction removes old entries)
- ✅ Faster reads (fewer segments)
- ✅ Bloom filters skip segments

**Problems**:

- ❌ Still slow reads (multiple seeks)
- ❌ No durability guarantee
- ❌ No range queries

**Key Learning**: Need better read structure

---

### Iteration 3: WAL + B-Tree

**Design**: Write-Ahead Log for durability, B-Tree for efficient reads

**Improvements**:

- ✅ Durability (WAL with fsync)
- ✅ Fast writes (sequential WAL)
- ✅ Fast reads (B-tree minimizes seeks)
- ✅ Range queries (B-tree ordering)
- ✅ Crash recovery (replay WAL)

**Problems**:

- ❌ Single machine limit
- ❌ No concurrency
- ❌ No transactions

**Key Learning**: Separate durability (WAL) from efficiency (B-tree)

---

### Iteration 4: MVCC + Transactions

**Design**: Multi-Version Concurrency Control, ACID transactions

**Improvements**:

- ✅ Concurrent reads/writes (no blocking)
- ✅ ACID transactions
- ✅ Snapshot isolation
- ✅ Optimistic concurrency

**Problems**:

- ❌ Single machine limit
- ❌ No high availability
- ❌ Limited throughput

**Key Learning**: MVCC enables concurrency without locks

---

### Iteration 5: Replication + Partitioning

**Design**: Primary-replica replication, hash-based partitioning

**Improvements**:

- ✅ Scalability (add more partitions)
- ✅ High availability (replicas)
- ✅ Read scaling (distribute reads)
- ✅ Fault tolerance

**Trade-offs**:

- ⚠️ Complexity (distributed systems)
- ⚠️ Eventual consistency (replication lag)
- ⚠️ Cross-partition queries expensive

**Key Learning**: Distribution enables scale but adds complexity

---

## Core Concepts Explained

### 1. Append-Only Log

**What**: Always append new entries, never modify existing

```
Time  Operation       Log File
t1    PUT a=1        [a=1]
t2    PUT b=2        [a=1, b=2]
t3    PUT a=3        [a=1, b=2, a=3]  ← a=1 still there
t4    DELETE b       [a=1, b=2, a=3, b=TOMBSTONE]
```

**Why fast**: Sequential writes are 100x faster than random writes

**Problem**: Log grows forever, need compaction

---

### 2. Compaction

**What**: Merge log segments, keep only latest values

```
Before:
Segment 1: [a=1, b=2, a=3]
Segment 2: [c=4, a=5, b=TOMBSTONE]

After Compaction:
Merged: [a=5, c=4]  ← Only latest values, b deleted
```

**When**: Background process, doesn't block writes

**Benefit**: Reclaim disk space, faster reads

---

### 3. Bloom Filter

**What**: Probabilistic data structure for set membership

```
bloom.add("user:1")
bloom.add("user:2")

bloom.contains("user:1")  → True (definitely in set)
bloom.contains("user:3")  → False (definitely NOT in set)
bloom.contains("user:2")  → True (might be false positive)
```

**Why useful**: Skip segments without key (save disk I/O)

**Space**: Few KB for millions of keys

---

### 4. Write-Ahead Log (WAL)

**What**: Log writes before applying them

```
Write Flow:
1. Append to WAL (sequential, fast)
2. fsync() to disk (durability)
3. Return success to client
4. Apply to B-tree later (can be async)

Crash Recovery:
1. Replay WAL entries
2. Rebuild B-tree state
3. Ready to serve
```

**Why**: Separates durability from performance

**Trade-off**: Write twice (WAL + B-tree), but WAL is fast

---

### 5. B-Tree

**What**: Balanced tree where each node = disk page

```
Structure:
- Each node has multiple keys (not binary)
- All leaves at same depth (balanced)
- Node size = disk page size (4 KB)

Example (order 3):
        [50]
       /    \
   [25,35]  [75,85]
   /  |  \  /  |  \
 [10][30][40][60][80][90]

Search for 30:
1. Root: 30 < 50, go left
2. [25,35]: 25 < 30 < 35, go middle
3. Found [30]
Total: 3 disk reads
```

**Why good for disk**:

- Minimizes seeks (few levels)
- Each node = one disk read
- Supports range queries (ordered)

**Operations**: O(log n) for search, insert, delete

---

### 6. MVCC (Multi-Version Concurrency Control)

**What**: Keep multiple versions of each value

```
Timeline:
t1: Tx1 writes a=1  → [a@t1=1]
t2: Tx2 reads a     → Sees a@t1=1
t3: Tx1 writes a=2  → [a@t1=1, a@t3=2]
t4: Tx2 reads a     → Still sees a@t1=1 (snapshot)
t5: Tx1 commits     → a@t3=2 visible to new transactions
t6: Tx3 reads a     → Sees a@t3=2
```

**Benefits**:

- Readers don't block writers
- Writers don't block readers
- Consistent snapshots

**Trade-off**: More storage (multiple versions), need garbage collection

---

### 7. Replication

**What**: Copy data to multiple servers

```
Primary-Replica:
[Primary] ← All writes
    ↓ (async replication)
[Replica 1] ← Reads
[Replica 2] ← Reads
```

**Synchronous**:

- Wait for replicas before acknowledging
- Strong consistency
- Higher latency

**Asynchronous**:

- Don't wait for replicas
- Eventual consistency
- Lower latency

---

### 8. Partitioning (Sharding)

**What**: Split data across multiple servers

```
Hash-based:
partition = hash(key) % num_partitions

Example (4 partitions):
user:1 → hash=5 → 5%4=1 → Partition 1
user:2 → hash=7 → 7%4=3 → Partition 3
user:3 → hash=8 → 8%4=0 → Partition 0
```

**Benefits**:

- Scale beyond single machine
- Distribute load

**Challenges**:

- Cross-partition queries
- Rebalancing
- Hotspots

---

## Final Architecture

```
[Clients]
    ↓
[Load Balancer]
    ↓
[Partition Router]
    ↓
┌─────────────┬─────────────┬─────────────┐
│ Partition 0 │ Partition 1 │ Partition 2 │
│             │             │             │
│ [Primary]   │ [Primary]   │ [Primary]   │
│  - WAL      │  - WAL      │  - WAL      │
│  - B-Tree   │  - B-Tree   │  - B-Tree   │
│  - MVCC     │  - MVCC     │  - MVCC     │
│     ↓       │     ↓       │     ↓       │
│ [Replica 1] │ [Replica 1] │ [Replica 1] │
│ [Replica 2] │ [Replica 2] │ [Replica 2] │
└─────────────┴─────────────┴─────────────┘
```

### Write Path

```
1. Client → Load Balancer → Router
2. Router: partition = hash(key) % N
3. Router → Primary of partition
4. Primary:
   - Write to WAL (durability)
   - Update B-tree (MVCC version)
   - Return success
   - Replicate async to replicas
5. Response to client
```

### Read Path

```
1. Client → Load Balancer → Router
2. Router: partition = hash(key) % N
3. Router → Any replica (load balance)
4. Replica:
   - Search B-tree
   - Return value at snapshot version
5. Response to client
```

---

## Capacity Estimation Example

### Requirements

- 100,000 writes/sec
- 1,000,000 reads/sec
- 10 TB data
- 99.99% availability

### Single Machine Capacity

- 10,000 writes/sec
- 50,000 reads/sec
- 2 TB storage

### Calculations

**Partitions for writes**:

```
100,000 / 10,000 = 10 partitions
```

**Partitions for reads**:

```
1,000,000 / 50,000 = 20 partitions
```

**Partitions for storage**:

```
10 TB / 2 TB = 5 partitions
```

**Choose**: 20 partitions (bottleneck is reads)

**With 3x replication**:

```
Total nodes: 20 × 3 = 60 nodes
Each partition: 1 primary + 2 replicas
```

**Cost (AWS)**:

```
Instance: r5.2xlarge (8 vCPU, 64 GB RAM, $0.504/hr)
Storage: 500 GB EBS per node
Cost: 60 × $0.504 × 24 × 30 = $21,772/month
```

---

## Interview Tips

### How to Present

**Start Simple**:

```
"Let me start with a basic key-value store and iterate..."
```

**Identify Problems**:

```
"This approach has a problem: writes are slow because..."
```

**Propose Solutions**:

```
"We can fix this by using an append-only log because..."
```

**Explain Trade-offs**:

```
"Append-only is fast but grows forever. We need compaction,
which adds complexity but reclaims space."
```

**Build Incrementally**:

```
Version 0 → Version 1 → Version 2 → ...
Each iteration addresses previous problems
```

### Key Points to Mention

**Disk I/O**:

- Sequential writes are fast
- Random seeks are slow
- Minimize disk seeks

**Durability**:

- fsync() ensures data on disk
- WAL provides durability
- Crash recovery via replay

**Concurrency**:

- MVCC enables lock-free reads
- Snapshot isolation for consistency
- Optimistic concurrency control

**Distribution**:

- Replication for availability
- Partitioning for scale
- Trade-offs in consistency

### Common Follow-up Questions

**Q: How do you handle hot keys?**

```
A: Add random suffix to distribute across partitions
   Or use dedicated high-performance partition
   Or cache hot keys in memory
```

**Q: What about cross-partition transactions?**

```
A: Use 2-Phase Commit (2PC) for atomicity
   Or design to avoid cross-partition transactions
   Or use eventual consistency
```

**Q: How do you rebalance partitions?**

```
A: Use consistent hashing to minimize data movement
   Or gradually move data in background
   Or add new partitions and redistribute
```

**Q: What if a partition becomes too large?**

```
A: Split partition into two
   Or use range-based partitioning
   Or increase partition count
```

---

## Comparison with Real Systems

### MySQL/PostgreSQL

- Uses B-tree for indexes ✓
- Uses WAL for durability ✓
- Supports MVCC ✓
- Replication available ✓
- Manual sharding required

### MongoDB

- Uses B-tree variant (WiredTiger) ✓
- Uses WAL (journal) ✓
- MVCC for concurrency ✓
- Built-in sharding ✓
- Eventual consistency by default

### Cassandra

- Uses LSM tree (not B-tree)
- Append-only with compaction ✓
- Tunable consistency
- Built-in partitioning ✓
- Leaderless replication

### DynamoDB (AWS)

- Managed service
- Automatic partitioning ✓
- Replication across AZs ✓
- Tunable consistency
- Serverless scaling

---

## Summary

### Key Takeaways

1. **Start simple, iterate**: Basic → Log → Compaction → WAL+BTree → MVCC → Distributed

2. **Separate concerns**:

   - WAL for durability
   - B-tree for efficiency
   - MVCC for concurrency

3. **Trade-offs everywhere**:

   - Performance vs durability
   - Consistency vs availability
   - Simplicity vs scalability

4. **Distribution adds complexity**:

   - But necessary for scale
   - Replication for availability
   - Partitioning for capacity

5. **First principles matter**:
   - Understand disk I/O
   - Know data structures
   - Reason about trade-offs

### What Makes This Production-Ready

✅ **Durability**: WAL with fsync
✅ **Performance**: B-tree + caching
✅ **Concurrency**: MVCC
✅ **Transactions**: ACID guarantees
✅ **Scalability**: Partitioning
✅ **Availability**: Replication
✅ **Monitoring**: Metrics and alerts
✅ **Recovery**: WAL replay

---

## Further Reading

- **Designing Data-Intensive Applications** (Chapter 3: Storage and Retrieval)
- **Database Internals** by Alex Petrov
- **PostgreSQL Documentation** (WAL, MVCC)
- **MySQL InnoDB Architecture**
- **Cassandra Architecture** (LSM trees)

---

_This completes the comprehensive on-disk database design from first principles!_
