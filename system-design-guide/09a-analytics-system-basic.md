# Analytics System - Part 1: Basic to Columnar + Chunking

## What is an Analytics System?

An **analytics system** processes large volumes of data for analytical queries (aggregations, trends, reports).

**Key Characteristics**:

- Read-heavy (99% reads)
- Aggregate queries (SUM, COUNT, AVG, GROUP BY)
- Large scans (millions/billions of rows)
- Historical data (years)

**Use Cases**:

- "Total sales by region last quarter"
- "Top 10 products by revenue"
- "User engagement trends"

---

## Requirements

**Functional**:

- Ingest 100,000 events/sec
- Aggregate queries with filters
- Response time: < 10 seconds

**Scale**:

- 100K events/sec = 8.6B events/day
- 1 KB per event = 8.6 TB/day
- Retain 2 years = 6.3 PB

---

## Version 0: Flat File

### Design

Store all events in single file, scan for queries.

```python
class NaiveAnalytics:
    def ingest(self, event):
        self.file.write(json.dumps(event) + '\n')

    def query(self, filters, aggregation):
        # Scan entire file
        for line in self.file:
            event = json.loads(line)
            if matches(event, filters):
                aggregate(event)
```

### Problems

❌ Scan entire file (24 hours for 8.6 TB!)
❌ No parallelism
❌ No indexing

---

## Iteration 1: Time Partitioning

### Improvement

Partition by date - one file per day.

```
/data/2024-01-15/events.log
/data/2024-01-16/events.log
/data/2024-01-17/events.log
```

### Benefits

✅ Query "last 7 days" → Scan 7 files (not entire dataset)
✅ 52x speedup for 7-day queries

### Problems

❌ Still slow (10 minutes for 7 days)
❌ Must read all fields even if only need one

---

## Iteration 2: Columnar Storage

### Concept

Store each field in separate file.

**Row Storage**:

```
events.log: [{timestamp, user, country}, {timestamp, user, country}, ...]
Query "COUNT by country" → Read ALL fields
```

**Column Storage**:

```
timestamp.col: [2024-01-15, 2024-01-15, ...]
user.col:      [user_123, user_456, ...]
country.col:   [US, UK, US, ...]

Query "COUNT by country" → Read ONLY country.col
```

### Why Better

1. **Read only needed columns** (3-10x less I/O)
2. **Better compression** (similar values compress well)
3. **Vectorized processing** (process column at once)

### Implementation

```python
class ColumnarAnalytics:
    def ingest(self, event):
        # Write each field to its column file
        for field, value in event.items():
            self.column_writers[field].write(value)

    def query(self, filters, aggregation):
        # Read only needed columns
        columns_needed = get_needed_columns(filters, aggregation)

        columns = {}
        for field in columns_needed:
            columns[field] = read_column(field)

        # Aggregate
        for i in range(row_count):
            if matches(columns, filters, i):
                aggregate(columns, i)
```

### Benefits

✅ 3-10x less I/O
✅ 10-100x compression
✅ Faster processing

### Problems

❌ Still sequential scan
❌ No parallelism

---

## Iteration 3: Chunking + Parallelism

### Improvements

1. **Split into chunks** (100 MB each)
2. **Min/max statistics** per chunk
3. **Parallel processing**

### Chunking

```
/data/2024-01-15/
    chunk_0000/
        timestamp.col
        country.col
        stats.json  ← min/max values
    chunk_0001/
        ...
    chunk_0002/
        ...
```

### Min/Max Statistics

```
Query: "timestamp between 10:00 and 11:00"

Chunk 0: min=09:00, max=09:30 → Skip!
Chunk 1: min=09:30, max=10:00 → Scan
Chunk 2: min=10:00, max=10:30 → Scan
Chunk 3: min=11:00, max=11:30 → Skip!

Scan 2 chunks instead of 4 → 50% reduction
```

### Parallel Processing

```python
def query_parallel(chunks, filters, aggregation):
    # Scan chunks in parallel
    with ThreadPoolExecutor(max_workers=100) as executor:
        futures = []
        for chunk in chunks:
            future = executor.submit(scan_chunk, chunk, filters)
            futures.append(future)

        # Merge results
        results = {}
        for future in as_completed(futures):
            chunk_results = future.result()
            merge(results, chunk_results)

    return results
```

### Performance

```
Query: "Last 7 days, page views by country"

Without optimization:
- Data: 60 TB
- Time: 60 TB / 100 MB/sec = 7 days

With optimizations:
- Columnar: 60 TB / 6 fields × 2 = 20 TB
- Chunk pruning: 20 TB × 50% = 10 TB
- Parallel (100 threads): 10 TB / 100 = 100 GB per thread
- Time: 100 GB / 100 MB/sec = 1000 seconds = 17 minutes

Still not fast enough!
```

### Problems

❌ 17 minutes still too slow
❌ Single machine limit
❌ Disk I/O bottleneck

---

## Key Concepts Summary

### Time Partitioning

- Split by date
- Query only relevant partitions
- Easy data management

### Columnar Storage

- Store columns separately
- Read only needed columns
- Better compression

### Chunking

- Split into small pieces
- Enable parallelism
- Manageable file sizes

### Statistics

- Store min/max per chunk
- Skip irrelevant chunks
- Reduce I/O

### Parallel Processing

- Multiple threads
- Utilize all cores
- Faster queries

---

_Continue to Part 2 for distributed processing and advanced optimizations_
