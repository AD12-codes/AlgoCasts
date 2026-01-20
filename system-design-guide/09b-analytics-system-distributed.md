# Analytics System - Part 2: Distributed Processing

## Iteration 4: Distributed Storage + Processing

### Problem

Single machine limits:

- Disk I/O: ~100 MB/sec
- Storage: ~10 TB
- CPU: 16-64 cores

For 6.3 PB data, need distributed system.

---

## Concept: Distributed File System

**Key Idea**: Split data across multiple machines.

```
Single Machine:
[Machine 1]
  /data/2024-01-15/chunk_0000/
  /data/2024-01-15/chunk_0001/
  ...all 8,600 chunks

Distributed (10 machines):
[Machine 1] - chunks 0000-0859
[Machine 2] - chunks 0860-1719
[Machine 3] - chunks 1720-2579
...
[Machine 10] - chunks 7740-8599

Each machine: 860 chunks × 100 MB = 86 GB
```

### Design

```
[Coordinator Node]
    ↓
[Worker 1] [Worker 2] [Worker 3] ... [Worker N]
   ↓          ↓          ↓              ↓
 [Disk]     [Disk]     [Disk]        [Disk]
```

### Implementation

```python
class DistributedAnalytics:
    def __init__(self, coordinator_addr, worker_addrs):
        self.coordinator_addr = coordinator_addr
        self.workers = worker_addrs
        self.num_workers = len(worker_addrs)

    def ingest(self, event):
        """Route event to worker based on partition"""
        timestamp = datetime.fromisoformat(event['timestamp'])
        partition = timestamp.strftime('%Y-%m-%d')

        # Determine worker using hash
        worker_id = hash(partition) % self.num_workers
        worker_addr = self.workers[worker_id]

        # Send to worker
        self._send_to_worker(worker_addr, event)

    def query(self, filters, aggregation):
        """Distribute query to all workers"""
        # Send query to all workers
        futures = []
        for worker_addr in self.workers:
            future = self._query_worker_async(
                worker_addr, filters, aggregation
            )
            futures.append(future)

        # Collect results
        all_results = []
        for future in futures:
            worker_results = future.result()
            all_results.append(worker_results)

        # Merge results
        final_results = self._merge_results(all_results)
        return final_results

    def _query_worker_async(self, worker_addr, filters, aggregation):
        """Send query to worker asynchronously"""
        import concurrent.futures
        executor = concurrent.futures.ThreadPoolExecutor()

        future = executor.submit(
            self._query_worker,
            worker_addr, filters, aggregation
        )
        return future

    def _query_worker(self, worker_addr, filters, aggregation):
        """Query single worker"""
        import requests

        response = requests.post(
            f"http://{worker_addr}/query",
            json={
                'filters': filters,
                'aggregation': aggregation
            },
            timeout=60
        )
        return response.json()

    def _merge_results(self, all_results):
        """Merge results from all workers"""
        merged = {}
        for worker_results in all_results:
            for key, value in worker_results.items():
                merged[key] = merged.get(key, 0) + value
        return merged


class Worker:
    """Worker node that stores and processes data"""

    def __init__(self, worker_id, data_dir):
        self.worker_id = worker_id
        self.data_dir = data_dir
        self.local_analytics = ChunkedAnalytics(data_dir)

    def ingest(self, event):
        """Store event locally"""
        self.local_analytics.ingest(event)

    def query(self, filters, aggregation):
        """Process query on local data"""
        return self.local_analytics.query(filters, aggregation)
```

### How It Works

**Ingestion**:

```
1. Event arrives at coordinator
2. Extract partition (date)
3. Hash partition to determine worker
4. Send event to worker
5. Worker stores locally using chunked columnar format

Example:
Event with date 2024-01-15
hash("2024-01-15") % 10 = 5
Send to Worker 5
```

**Query**:

```
1. Coordinator receives query
2. Broadcast query to ALL workers
3. Each worker:
   - Scans local chunks
   - Applies filters
   - Computes partial aggregation
   - Returns results
4. Coordinator merges results
5. Return to client

Example: "COUNT by country"
Worker 1: {US: 100, UK: 50}
Worker 2: {US: 150, UK: 75}
Worker 3: {US: 120, UK: 60}
Merged:   {US: 370, UK: 185}
```

### Benefits

✅ **Scale storage**: 10 machines = 100 TB capacity
✅ **Scale processing**: 10 machines = 10x throughput
✅ **Parallel I/O**: All disks read simultaneously

### Performance

```
Query: "Last 7 days, page views by country"

Data per worker: 10 TB / 10 = 1 TB
Time per worker: 1 TB / 100 MB/sec = 10,000 seconds
With parallelism: 10,000 seconds (all workers run simultaneously)

Still 2.7 hours! Need more optimization.
```

---

## Iteration 5: Pre-Aggregation + Materialized Views

### Concept: Pre-Aggregation

**Key Idea**: Pre-compute common aggregations during ingestion.

```
Without Pre-Aggregation:
Query "page views by country per hour"
→ Scan all events (billions)
→ Aggregate at query time
→ Slow

With Pre-Aggregation:
During ingestion:
→ Aggregate events by (hour, country)
→ Store aggregated data
Query time:
→ Read pre-aggregated data (thousands of rows)
→ Fast!
```

### Design

```
[Raw Events] → [Aggregation Pipeline] → [Aggregated Tables]
                                      ↓
                                [Query Engine]
```

### Implementation

```python
class PreAggregatedAnalytics:
    def __init__(self, data_dir):
        self.data_dir = data_dir
        self.raw_storage = ChunkedAnalytics(f"{data_dir}/raw")
        self.agg_storage = {}  # aggregation_key → storage

        # Define pre-aggregations
        self.aggregations = [
            {
                'name': 'hourly_by_country',
                'dimensions': ['hour', 'country'],
                'metrics': ['count', 'sum_duration']
            },
            {
                'name': 'daily_by_device',
                'dimensions': ['day', 'device'],
                'metrics': ['count', 'unique_users']
            }
        ]

        # Create storage for each aggregation
        for agg in self.aggregations:
            self.agg_storage[agg['name']] = ChunkedAnalytics(
                f"{data_dir}/agg/{agg['name']}"
            )

    def ingest(self, event):
        """Store raw event and update aggregations"""
        # Store raw event
        self.raw_storage.ingest(event)

        # Update pre-aggregations
        for agg in self.aggregations:
            agg_event = self._aggregate_event(event, agg)
            self.agg_storage[agg['name']].ingest(agg_event)

    def _aggregate_event(self, event, agg_spec):
        """Convert event to aggregated format"""
        timestamp = datetime.fromisoformat(event['timestamp'])

        agg_event = {}

        # Extract dimensions
        for dim in agg_spec['dimensions']:
            if dim == 'hour':
                agg_event['hour'] = timestamp.strftime('%Y-%m-%d %H:00:00')
            elif dim == 'day':
                agg_event['day'] = timestamp.strftime('%Y-%m-%d')
            else:
                agg_event[dim] = event.get(dim)

        # Extract metrics
        agg_event['count'] = 1
        if 'sum_duration' in agg_spec['metrics']:
            agg_event['sum_duration'] = event.get('duration_ms', 0)
        if 'unique_users' in agg_spec['metrics']:
            agg_event['user_id'] = event.get('user_id')

        return agg_event

    def query(self, filters, aggregation):
        """Route query to appropriate storage"""
        # Determine if query can use pre-aggregation
        agg_name = self._find_matching_aggregation(filters, aggregation)

        if agg_name:
            # Use pre-aggregated data
            return self.agg_storage[agg_name].query(filters, aggregation)
        else:
            # Fall back to raw data
            return self.raw_storage.query(filters, aggregation)

    def _find_matching_aggregation(self, filters, aggregation):
        """Find pre-aggregation that matches query"""
        group_by = aggregation.get('group_by')

        for agg in self.aggregations:
            if group_by in agg['dimensions']:
                return agg['name']

        return None
```

### How Pre-Aggregation Works

**Ingestion**:

```
Raw Event:
{
    timestamp: "2024-01-15 10:30:45",
    country: "US",
    device: "mobile",
    duration_ms: 2500
}

Pre-Aggregation 1 (hourly_by_country):
{
    hour: "2024-01-15 10:00:00",
    country: "US",
    count: 1,
    sum_duration: 2500
}

Pre-Aggregation 2 (daily_by_device):
{
    day: "2024-01-15",
    device: "mobile",
    count: 1
}

Store in separate tables
```

**Query**:

```
Query: "Page views by country per hour, last 7 days"

Without pre-aggregation:
- Scan 8.6B events × 7 days = 60B events
- Aggregate at query time
- Time: Hours

With pre-aggregation:
- Scan hourly_by_country table
- 7 days × 24 hours × 200 countries = 33,600 rows
- Already aggregated!
- Time: Milliseconds

Speedup: 1,000,000x!
```

### Benefits

✅ **Extremely fast queries** (milliseconds vs hours)
✅ **Small data size** (thousands vs billions of rows)
✅ **Predictable performance**

### Trade-offs

⚠️ **Limited flexibility**: Only pre-defined aggregations
⚠️ **Storage overhead**: Store multiple copies
⚠️ **Ingestion complexity**: Must update all aggregations

---

## Iteration 6: Indexing + Sorting

### Concept: Sorted Chunks

**Key Idea**: Sort chunks by commonly filtered columns.

```
Unsorted chunk (country column):
[US, UK, US, CA, US, UK, CA, US, UK, ...]
Query "country = US" → Must scan entire chunk

Sorted chunk (country column):
[CA, CA, ..., UK, UK, ..., US, US, ...]
Query "country = US" → Binary search to US section
→ Skip CA and UK sections
```

### Implementation

```python
class SortedChunkedAnalytics:
    def __init__(self, data_dir, sort_key='timestamp'):
        self.data_dir = data_dir
        self.sort_key = sort_key
        self.chunk_buffer = []
        self.chunk_size = 100_000

    def ingest(self, event):
        """Buffer and sort before writing"""
        self.chunk_buffer.append(event)

        if len(self.chunk_buffer) >= self.chunk_size:
            self._flush_sorted_chunk()

    def _flush_sorted_chunk(self):
        """Sort buffer and write chunk"""
        # Sort by sort key
        self.chunk_buffer.sort(key=lambda e: e[self.sort_key])

        # Write sorted chunk
        chunk_id = self._get_next_chunk_id()
        chunk_dir = f"{self.data_dir}/chunk_{chunk_id:04d}"
        os.makedirs(chunk_dir, exist_ok=True)

        # Write columns
        columns = self._transpose_events(self.chunk_buffer)
        stats = {}

        for field, values in columns.items():
            col_path = f"{chunk_dir}/{field}.col"
            self._write_column(col_path, values)

            stats[field] = {
                'min': values[0],  # First value (sorted)
                'max': values[-1],  # Last value (sorted)
                'count': len(values),
                'sorted': (field == self.sort_key)
            }

        # Write statistics
        with open(f"{chunk_dir}/stats.json", 'w') as f:
            json.dump(stats, f)

        self.chunk_buffer = []

    def query(self, filters, aggregation):
        """Use sorting for faster filtering"""
        chunks = self._get_all_chunks()

        # Filter chunks using statistics
        relevant_chunks = []
        for chunk in chunks:
            stats = self._load_stats(chunk)

            # Check sort key filter
            if self.sort_key in filters:
                filter_value = filters[self.sort_key]
                if filter_value < stats[self.sort_key]['min']:
                    continue  # Skip chunk
                if filter_value > stats[self.sort_key]['max']:
                    continue  # Skip chunk

            relevant_chunks.append(chunk)

        # Scan relevant chunks
        return self._parallel_scan(relevant_chunks, filters, aggregation)
```

### Concept: Bloom Filters for Membership

**Key Idea**: Quickly check if value exists in chunk.

```python
class BloomFilter:
    """Probabilistic set membership test"""

    def __init__(self, size=10000, num_hashes=3):
        self.size = size
        self.num_hashes = num_hashes
        self.bits = [False] * size

    def add(self, value):
        """Add value to set"""
        for i in range(self.num_hashes):
            idx = hash(f"{value}:{i}") % self.size
            self.bits[idx] = True

    def contains(self, value):
        """Check if value might be in set"""
        for i in range(self.num_hashes):
            idx = hash(f"{value}:{i}") % self.size
            if not self.bits[idx]:
                return False  # Definitely not in set
        return True  # Might be in set (or false positive)

# Usage
bloom = BloomFilter()
for value in chunk_values:
    bloom.add(value)

# Query
if not bloom.contains(query_value):
    skip_chunk()  # Definitely not in chunk
else:
    scan_chunk()  # Might be in chunk
```

### Benefits

✅ **Faster filtering**: Binary search on sorted columns
✅ **Better chunk pruning**: More accurate min/max
✅ **Bloom filters**: Skip chunks quickly

---

## Complete Architecture

```
┌─────────────────────────────────────────────┐
│              Client Applications             │
└──────────────────┬──────────────────────────┘
                   ↓
┌─────────────────────────────────────────────┐
│           Coordinator Node                   │
│  - Query planning                            │
│  - Result merging                            │
│  - Load balancing                            │
└──────────────────┬──────────────────────────┘
                   ↓
        ┌──────────┴──────────┐
        ↓                     ↓
┌──────────────┐      ┌──────────────┐
│  Worker 1    │ ...  │  Worker N    │
│              │      │              │
│ Raw Data:    │      │ Raw Data:    │
│  - Columnar  │      │  - Columnar  │
│  - Chunked   │      │  - Chunked   │
│  - Sorted    │      │  - Sorted    │
│              │      │              │
│ Aggregated:  │      │ Aggregated:  │
│  - Hourly    │      │  - Hourly    │
│  - Daily     │      │  - Daily     │
└──────────────┘      └──────────────┘
```

### Data Flow

**Ingestion**:

```
1. Event arrives at coordinator
2. Coordinator routes to worker (hash partition)
3. Worker buffers event
4. When buffer full:
   a. Sort by timestamp
   b. Write columnar chunks
   c. Compute statistics (min/max, bloom filter)
   d. Update pre-aggregations
5. Acknowledge to client
```

**Query**:

```
1. Client sends query to coordinator
2. Coordinator:
   a. Determine if pre-aggregation can be used
   b. If yes: Query aggregated tables
   c. If no: Query raw data
3. Broadcast query to all workers
4. Each worker:
   a. Filter chunks using statistics
   b. Scan relevant chunks in parallel
   c. Apply filters and aggregate
   d. Return partial results
5. Coordinator merges results
6. Return to client
```

---

## Capacity Estimation

### Requirements

- 100,000 events/sec
- 1 KB per event
- 2 years retention

### Storage

**Raw data**:

```
100K events/sec × 86,400 sec/day = 8.6B events/day
8.6B × 1 KB = 8.6 TB/day
8.6 TB/day × 730 days = 6.3 PB

With columnar compression (10x):
6.3 PB / 10 = 630 TB
```

**Pre-aggregated data**:

```
Hourly aggregations:
730 days × 24 hours × 1000 dimensions = 17.5M rows
17.5M × 100 bytes = 1.75 GB

Daily aggregations:
730 days × 1000 dimensions = 730K rows
730K × 100 bytes = 73 MB

Total aggregated: ~2 GB (negligible)
```

**Total storage**: 630 TB

### Machines

**Storage per machine**: 10 TB
**Machines needed**: 630 TB / 10 TB = 63 machines

**With 3x replication**: 63 × 3 = 189 machines

### Query Performance

```
Query: "Page views by country, last 7 days"

Using pre-aggregation:
- Data: 7 days × 24 hours × 200 countries = 33,600 rows
- Size: 33,600 × 100 bytes = 3.36 MB
- Workers: 189 machines
- Data per worker: 3.36 MB / 189 = 18 KB
- Time: 18 KB / 100 MB/sec = 0.18 ms
- Network overhead: ~100 ms
- Total: ~100 ms

Without pre-aggregation (raw scan):
- Data: 7 days × 8.6 TB = 60 TB
- With compression: 6 TB
- Data per worker: 6 TB / 189 = 32 GB
- Time: 32 GB / 100 MB/sec = 320 seconds
- Total: ~5 minutes
```

---

## Key Optimizations Summary

### 1. Time Partitioning

- Split by date
- Query only relevant dates
- **Speedup**: 50x

### 2. Columnar Storage

- Store columns separately
- Read only needed columns
- **Speedup**: 3-10x

### 3. Compression

- Run-length encoding
- Dictionary encoding
- **Reduction**: 10-100x

### 4. Chunking

- Small manageable pieces
- Parallel processing
- **Speedup**: 100x (with 100 threads)

### 5. Statistics (Min/Max)

- Skip irrelevant chunks
- **Reduction**: 50%

### 6. Sorting

- Binary search
- Better pruning
- **Speedup**: 10x

### 7. Pre-Aggregation

- Pre-compute common queries
- **Speedup**: 1,000,000x

### 8. Distribution

- Multiple machines
- Parallel I/O
- **Speedup**: Nx (N machines)

---

## Interview Discussion Points

### When Asked About Trade-offs

**Pre-Aggregation vs Raw Queries**:

```
Pre-Aggregation:
+ Extremely fast (milliseconds)
+ Predictable performance
- Limited flexibility
- Storage overhead
- Must define upfront

Raw Queries:
+ Unlimited flexibility
+ No pre-planning needed
- Slower (minutes)
- Unpredictable performance
```

**Columnar vs Row Storage**:

```
Columnar:
+ Better for analytics (read few columns)
+ Better compression
- Slower for single-row lookups
- More complex writes

Row:
+ Better for transactions (read/write entire row)
+ Simpler
- Poor for analytics
- Less compression
```

### When Asked About Scale

**Vertical Scaling Limits**:

```
Single machine:
- Disk I/O: 100 MB/sec
- Storage: 10 TB
- CPU: 64 cores

Beyond this: Must distribute
```

**Horizontal Scaling**:

```
Add more workers:
- 10 workers = 10x capacity
- 100 workers = 100x capacity

Challenges:
- Coordinator bottleneck
- Network bandwidth
- Result merging
```

---

_This completes the distributed analytics system design!_
