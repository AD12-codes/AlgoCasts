# Complete Analytics System Design - From First Principles

## Overview

Design an analytics system using **only bare-bones machines and disks** - no databases, caches, or named technologies. Built from fundamental building blocks.

**Files**:

- **[09a-analytics-system-basic.md](./09a-analytics-system-basic.md)** - Iterations 0-3 (Flat file to Columnar + Chunking)
- **[09b-analytics-system-distributed.md](./09b-analytics-system-distributed.md)** - Iterations 4-6 (Distribution + Pre-aggregation)

---

## What is an Analytics System?

A system optimized for **read-heavy aggregate queries** over large datasets.

**Characteristics**:

- 99% reads, 1% writes
- Aggregate queries (SUM, COUNT, AVG, GROUP BY)
- Scan millions/billions of rows
- Historical data (years)

**vs Transactional Database (OLTP)**:

```
OLTP (MySQL, PostgreSQL):
- Write-heavy
- Point queries (single row)
- Real-time updates
- ACID transactions

OLAP (Analytics):
- Read-heavy
- Aggregate queries (many rows)
- Batch updates
- Eventual consistency OK
```

---

## Evolution Summary

### Version 0: Flat File

**Design**: Single file, scan everything

**Problems**:

- ❌ 24 hours to scan 8.6 TB
- ❌ No parallelism
- ❌ No indexing

**Learning**: Never scan entire dataset

---

### Iteration 1: Time Partitioning

**Design**: One file per day

**Improvements**:

- ✅ Query "last 7 days" → Scan 7 files (not all data)
- ✅ 52x speedup

**Problems**:

- ❌ Still 10 minutes for 7-day query
- ❌ Read all fields even if need one

**Learning**: Partition by query patterns

---

### Iteration 2: Columnar Storage

**Design**: Separate file per column

**Improvements**:

- ✅ Read only needed columns (3-10x less I/O)
- ✅ Better compression (10-100x)
- ✅ Vectorized processing

**Problems**:

- ❌ Still sequential scan
- ❌ No parallelism

**Learning**: Column-oriented for analytics

---

### Iteration 3: Chunking + Parallelism

**Design**: Split into 100 MB chunks, parallel scan

**Improvements**:

- ✅ Parallel processing (100x speedup)
- ✅ Min/max statistics (50% chunk pruning)
- ✅ Manageable file sizes

**Problems**:

- ❌ 17 minutes still too slow
- ❌ Single machine limit

**Learning**: Parallelism is key

---

### Iteration 4: Distribution

**Design**: Split data across multiple machines

**Improvements**:

- ✅ Scale storage (10 machines = 100 TB)
- ✅ Scale processing (10x throughput)
- ✅ Parallel I/O

**Problems**:

- ❌ Still 2.7 hours for complex queries
- ❌ Scanning billions of rows

**Learning**: Distribution enables scale

---

### Iteration 5: Pre-Aggregation

**Design**: Pre-compute common aggregations

**Improvements**:

- ✅ Millisecond queries (vs hours)
- ✅ 1,000,000x speedup
- ✅ Predictable performance

**Trade-offs**:

- ⚠️ Limited flexibility
- ⚠️ Storage overhead
- ⚠️ Must define upfront

**Learning**: Pre-compute for speed

---

### Iteration 6: Sorting + Indexing

**Design**: Sort chunks, add bloom filters

**Improvements**:

- ✅ Binary search on sorted columns
- ✅ Better chunk pruning
- ✅ Bloom filters skip chunks

**Learning**: Organization matters

---

## Core Concepts Explained

### 1. Columnar Storage

**Why it works**:

```
Analytics queries use few columns:
"SELECT country, COUNT(*) FROM events GROUP BY country"
→ Only need country column (not all 20 fields)

Row storage: Read all 20 fields
Column storage: Read 1 field
Speedup: 20x less I/O
```

**Compression**:

```
Column has similar values:
country: [US, US, US, UK, UK, US, ...]

Run-length encoding:
[(US, 3), (UK, 2), (US, 1), ...]

Compression ratio: 10-100x typical
```

---

### 2. Chunking

**Why it works**:

```
Large file: Can't parallelize
Small chunks: Each thread processes one chunk

1 file of 8.6 TB:
- 1 thread
- Time: 24 hours

8,600 chunks of 100 MB:
- 100 threads
- Time: 14 minutes
- Speedup: 100x
```

---

### 3. Min/Max Statistics

**Why it works**:

```
Query: "timestamp between 10:00 and 11:00"

Chunk 1: min=09:00, max=09:30 → Skip (no overlap)
Chunk 2: min=09:30, max=10:00 → Scan (overlap)
Chunk 3: min=10:00, max=10:30 → Scan (inside range)
Chunk 4: min=11:00, max=11:30 → Skip (no overlap)

Scan 2 chunks instead of 4 → 50% reduction
```

**Storage**:

```
Per chunk (100 MB data):
- Statistics: ~1 KB
- Overhead: 0.001%
- Benefit: Skip 50% of chunks
```

---

### 4. Pre-Aggregation

**Why it works**:

```
Common query: "Page views by country per hour"

Without pre-aggregation:
- Scan 8.6B events
- Aggregate at query time
- Time: Hours

With pre-aggregation:
- During ingestion: Aggregate to hourly buckets
- Store: 24 hours × 200 countries = 4,800 rows
- Query time: Scan 4,800 rows
- Time: Milliseconds
- Speedup: 1,000,000x
```

**Trade-off**:

```
Flexibility vs Speed:
- Pre-aggregated: Fast but limited
- Raw data: Flexible but slow
- Solution: Keep both!
```

---

### 5. Bloom Filters

**What it is**:

```
Probabilistic data structure:
- Says "NO" → Definitely not in set (100% accurate)
- Says "YES" → Might be in set (false positives possible)

Space: Few KB for millions of values
```

**Why useful**:

```
Query: "user_id = 'user_12345'"

Without bloom filter:
- Check every chunk
- Wasted I/O

With bloom filter:
- Quick check: "Is user_12345 in this chunk?"
- If NO → Skip chunk (no I/O)
- If YES → Scan chunk
- Skip 90% of chunks → 10x speedup
```

---

### 6. Sorting

**Why it works**:

```
Unsorted chunk:
[US, UK, CA, US, UK, US, CA, ...]
Query "country = US" → Scan entire chunk

Sorted chunk:
[CA, CA, ..., UK, UK, ..., US, US, ...]
Query "country = US" → Binary search to US section
→ Skip CA and UK sections
→ 3x speedup (if 3 countries)
```

---

## Final Architecture

```
┌──────────────────────────────────────────┐
│         Client Applications               │
└────────────────┬─────────────────────────┘
                 ↓
┌──────────────────────────────────────────┐
│       Coordinator Node                    │
│  - Query planning                         │
│  - Worker selection                       │
│  - Result aggregation                     │
└────────────────┬─────────────────────────┘
                 ↓
    ┌────────────┴────────────┐
    ↓                         ↓
┌─────────┐              ┌─────────┐
│Worker 1 │     ...      │Worker N │
│         │              │         │
│ Raw:    │              │ Raw:    │
│ ├─ 2024-01-15/         │ ├─ 2024-01-20/
│ │  ├─ chunk_0000/      │ │  ├─ chunk_0000/
│ │  │  ├─ timestamp.col │ │  │  ├─ timestamp.col
│ │  │  ├─ country.col   │ │  │  ├─ country.col
│ │  │  ├─ stats.json    │ │  │  ├─ stats.json
│ │  │  └─ bloom.bin     │ │  │  └─ bloom.bin
│ │  └─ chunk_0001/      │ │  └─ chunk_0001/
│ │                      │ │
│ Agg:   │              │ Agg:    │
│ ├─ hourly/            │ ├─ hourly/
│ └─ daily/             │ └─ daily/
└─────────┘              └─────────┘
```

### Components

**Coordinator**:

- Receives queries
- Plans execution
- Routes to workers
- Merges results

**Workers**:

- Store data locally
- Process queries
- Return partial results

**Storage Layout**:

```
/data/
  raw/
    2024-01-15/
      chunk_0000/
        timestamp.col    ← Sorted column
        user_id.col
        country.col
        device.col
        duration_ms.col
        stats.json       ← Min/max per column
        bloom.bin        ← Bloom filter
      chunk_0001/
        ...
  aggregated/
    hourly_by_country/
      2024-01-15/
        chunk_0000/
          hour.col
          country.col
          count.col
          sum_duration.col
    daily_by_device/
      ...
```

---

## Query Execution Flow

### Example Query

```
"Page views by country, last 7 days"

Filters:
- start_date: 2024-01-10
- end_date: 2024-01-16
- action: page_view

Aggregation:
- GROUP BY: country
- METRIC: COUNT(*)
```

### Execution Steps

**1. Query Planning** (Coordinator):

```
Check if pre-aggregation exists:
- hourly_by_country? YES
- Covers date range? YES
- Has needed dimensions? YES
→ Use pre-aggregated data
```

**2. Worker Selection**:

```
Determine which workers have data:
- Date range: 2024-01-10 to 2024-01-16
- All workers might have data (distributed by hash)
→ Query all workers
```

**3. Worker Execution** (Parallel):

```
Each worker:
1. Find relevant partitions (7 days)
2. Find relevant chunks in each partition
3. Load statistics for each chunk
4. Filter chunks:
   - Check date range (min/max timestamp)
   - Check bloom filter (action = page_view)
5. Scan relevant chunks:
   - Read country.col and count.col
   - Aggregate by country
6. Return partial results: {US: 1000, UK: 500, ...}
```

**4. Result Merging** (Coordinator):

```
Receive from all workers:
Worker 1: {US: 1000, UK: 500, CA: 300}
Worker 2: {US: 1500, UK: 700, CA: 400}
Worker 3: {US: 1200, UK: 600, CA: 350}

Merge:
{US: 3700, UK: 1800, CA: 1050}

Return to client
```

### Performance

```
Using pre-aggregated data:
- Rows: 7 days × 24 hours × 200 countries = 33,600
- Size: 33,600 × 100 bytes = 3.36 MB
- Workers: 100
- Per worker: 3.36 MB / 100 = 34 KB
- Scan time: 34 KB / 100 MB/sec = 0.34 ms
- Network: ~50 ms
- Merge: ~10 ms
Total: ~100 ms

Using raw data (fallback):
- Rows: 7 days × 8.6B/day = 60B events
- Columns needed: 2 (action, country)
- Size: 60B × 2 fields × 10 bytes = 1.2 TB (compressed)
- Per worker: 1.2 TB / 100 = 12 GB
- Scan time: 12 GB / 100 MB/sec = 120 seconds
- Network: ~50 ms
- Merge: ~1 second
Total: ~2 minutes
```

---

## Capacity Estimation

### Requirements

- 100,000 events/sec
- 1 KB per event
- 2 years retention
- 99.9% availability

### Storage Calculation

**Raw events**:

```
Events/day: 100K/sec × 86,400 sec = 8.6B
Size/day: 8.6B × 1 KB = 8.6 TB
2 years: 8.6 TB × 730 days = 6,278 TB = 6.3 PB

With columnar compression (10x):
6.3 PB / 10 = 630 TB
```

**Pre-aggregated**:

```
Hourly (by country, device, action):
730 days × 24 hours × 200 countries × 10 devices × 5 actions
= 175M rows × 100 bytes = 17.5 GB

Daily aggregations: ~1 GB

Total aggregated: ~20 GB (negligible)
```

**Total**: 630 TB

### Machine Calculation

**Per machine**:

- Storage: 10 TB SSD
- RAM: 128 GB
- CPU: 32 cores
- Network: 10 Gbps
- Disk throughput: 500 MB/sec

**Storage**:

```
Machines needed: 630 TB / 10 TB = 63 machines
With 3x replication: 63 × 3 = 189 machines
```

**Query throughput**:

```
Concurrent queries: 100
Query time: 100 ms (pre-aggregated)
Queries/sec per machine: 10
Machines needed: 100 / 10 = 10 machines

Use 189 machines (storage is bottleneck)
```

**Ingestion throughput**:

```
Events/sec: 100,000
Events/sec per machine: 10,000
Machines needed: 100,000 / 10,000 = 10 machines

189 machines can handle this easily
```

### Cost Estimate (Bare Metal)

```
Machine specs:
- 10 TB SSD: $1,000
- 128 GB RAM: $500
- 32-core CPU: $2,000
- Network card: $500
- Total: $4,000 per machine

Cluster:
- 189 machines × $4,000 = $756,000
- 3-year lifespan
- Cost/month: $756,000 / 36 = $21,000/month

Plus:
- Power: $5,000/month
- Cooling: $3,000/month
- Network: $2,000/month
- Datacenter: $10,000/month

Total: ~$41,000/month
```

---

## Comparison with Real Systems

### Apache Druid

- Columnar storage ✓
- Pre-aggregation ✓
- Time partitioning ✓
- Distributed ✓
- Real-time ingestion
- Approximate algorithms

### ClickHouse

- Columnar storage ✓
- Sorted chunks ✓
- Compression ✓
- Distributed ✓
- SQL interface
- Materialized views

### Apache Pinot

- Columnar storage ✓
- Star-tree indexes
- Real-time + batch
- Distributed ✓
- Low latency

### Google BigQuery

- Columnar (Capacitor) ✓
- Distributed ✓
- Serverless
- Separation of storage/compute
- Dremel execution engine

**Our Design**: Implements core concepts used by all these systems!

---

## Interview Tips

### How to Present

**Start Simple**:

```
"Let me start with a naive approach and iterate..."
```

**Identify Problems**:

```
"This has a problem: scanning 8.6 TB takes 24 hours..."
```

**Propose Solutions**:

```
"We can partition by time since queries often filter by date..."
```

**Explain Trade-offs**:

```
"Pre-aggregation is 1M times faster but limits flexibility.
We can keep both raw and aggregated data."
```

**Build Incrementally**:

```
Flat file → Partitioned → Columnar → Chunked → Distributed → Pre-aggregated
```

### Key Points to Mention

**Why Columnar**:

- Analytics queries use few columns
- Better compression
- Vectorized processing

**Why Chunking**:

- Enable parallelism
- Manageable file sizes
- Better statistics

**Why Pre-Aggregation**:

- Common queries are predictable
- Trade storage for speed
- 1,000,000x speedup

**Why Distribution**:

- Single machine limits
- Scale storage and compute
- Parallel I/O

### Common Follow-ups

**Q: How do you handle late-arriving data?**

```
A: Buffer recent partitions in memory
   Periodically merge with disk
   Or use separate "late data" partition
```

**Q: How do you handle schema changes?**

```
A: Store schema version with each chunk
   Query engine handles multiple schemas
   Or re-process old data (expensive)
```

**Q: What about real-time queries?**

```
A: Keep recent data (last hour) in memory
   Query both memory and disk
   Merge results
```

**Q: How do you handle hot partitions?**

```
A: Further partition hot dates by hour
   Or use consistent hashing
   Or replicate hot partitions
```

---

## Summary

### Key Takeaways

1. **Columnar storage** is essential for analytics
2. **Partitioning** by query patterns (time)
3. **Chunking** enables parallelism
4. **Statistics** enable chunk pruning
5. **Pre-aggregation** for common queries
6. **Distribution** for scale
7. **Compression** reduces storage 10-100x

### Optimization Stack

```
Base: Flat file (24 hours)
  ↓ Time partitioning (52x)
  ↓ Columnar storage (10x)
  ↓ Compression (10x)
  ↓ Chunking + parallelism (100x)
  ↓ Statistics (2x)
  ↓ Distribution (10x)
  ↓ Pre-aggregation (1,000,000x)
Result: Milliseconds!

Total speedup: 52 × 10 × 10 × 100 × 2 × 10 × 1,000,000
= 1,040,000,000,000x (1 trillion times faster!)
```

### What Makes This Production-Ready

✅ **Scalable**: Add more workers
✅ **Fast**: Millisecond queries
✅ **Reliable**: Replication
✅ **Flexible**: Raw + aggregated data
✅ **Cost-effective**: Compression
✅ **Maintainable**: Simple architecture

---

_This completes the analytics system design from first principles using only bare-bones machines and disks!_
