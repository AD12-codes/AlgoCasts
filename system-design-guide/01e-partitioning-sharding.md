# Partitioning and Sharding - Deep Dive

## Overview

**Partitioning** (also called **Sharding**) is the process of splitting a large dataset across multiple machines. When a single machine can't hold all your data or handle all your queries, you partition.

### Why Partition?

**Problem**: Single database limitations

```
Database with 10TB of data:
- Single machine can't hold it all
- Queries become slow (scanning huge dataset)
- Write throughput limited by single disk
- Single point of failure
```

**Solution**: Split across multiple machines

```
Partition 1: 2TB (users A-E)
Partition 2: 2TB (users F-J)
Partition 3: 2TB (users K-O)
Partition 4: 2TB (users P-T)
Partition 5: 2TB (users U-Z)

Benefits:
- Each machine handles less data
- Queries parallelized across partitions
- Write throughput scales linearly
- No single point of failure
```

## Partitioning Strategies

### 1. Range-Based Partitioning

**Concept**: Partition data based on ranges of a key.

**Example - User IDs**:

```
Partition 1: user_id 1 - 1,000,000
Partition 2: user_id 1,000,001 - 2,000,000
Partition 3: user_id 2,000,001 - 3,000,000
Partition 4: user_id 3,000,001 - 4,000,000
```

**Example - Timestamps**:

```
Partition 1: Jan 2024 data
Partition 2: Feb 2024 data
Partition 3: Mar 2024 data
Partition 4: Apr 2024 data
```

**Example - Alphabetical**:

```
Partition 1: Names A-F
Partition 2: Names G-L
Partition 3: Names M-R
Partition 4: Names S-Z
```

**How Routing Works**:

```python
def get_partition(user_id):
    if user_id <= 1_000_000:
        return "partition_1"
    elif user_id <= 2_000_000:
        return "partition_2"
    elif user_id <= 3_000_000:
        return "partition_3"
    else:
        return "partition_4"

# Query
user_id = 1_500_000
partition = get_partition(user_id)  # partition_2
query(partition, f"SELECT * FROM users WHERE id={user_id}")
```

**Advantages**:

```
✓ Simple to implement
✓ Easy to understand
✓ Range queries are efficient
  Example: "Get all users with ID between 1M and 2M"
  → Query only Partition 2
✓ Easy to add new partitions (just extend range)
```

**Disadvantages**:

```
✗ Hot spots (uneven distribution)
  Example: Most users have IDs in 1-1M range
  → Partition 1 overloaded, others idle

✗ Sequential writes create hot partition
  Example: New users get sequential IDs
  → All writes go to last partition

✗ Requires knowledge of data distribution
```

**Hot Spot Example**:

```
E-commerce site partitioned by date:

Partition 1: Jan 2024 (old data, rarely accessed)
Partition 2: Feb 2024 (old data, rarely accessed)
Partition 3: Mar 2024 (old data, rarely accessed)
Partition 4: Apr 2024 (current month, ALL traffic!)

Result: Partition 4 overwhelmed, others wasted
```

**When to Use**:

- Data has natural ranges
- Range queries are common
- Data distribution is relatively even
- Time-series data (with rotation strategy)

**AWS Implementation**:

- **DynamoDB**: Supports range-based sort keys within partitions
- **Kinesis**: Shards can use range-based partition keys

---

### 2. Hash-Based Partitioning

**Concept**: Use a hash function to determine partition.

**How It Works**:

```python
def get_partition(key):
    hash_value = hash(key)  # e.g., MD5, SHA-256, or simple hash
    partition_number = hash_value % num_partitions
    return f"partition_{partition_number}"

# Example
user_id = "user_12345"
hash_value = hash(user_id)  # e.g., 987654321
partition = 987654321 % 4  # 4 partitions
# partition = 1

# User goes to Partition 1
```

**Detailed Example**:

```
4 partitions, hash function: hash(key) % 4

user_1 → hash=5 → 5%4=1 → Partition 1
user_2 → hash=7 → 7%4=3 → Partition 3
user_3 → hash=8 → 8%4=0 → Partition 0
user_4 → hash=2 → 2%4=2 → Partition 2
user_5 → hash=9 → 9%4=1 → Partition 1

Distribution:
Partition 0: user_3
Partition 1: user_1, user_5
Partition 2: user_4
Partition 3: user_2
```

**Advantages**:

```
✓ Even distribution (good hash function)
✓ No hot spots (data spread uniformly)
✓ Simple to implement
✓ Works well for random access patterns
```

**Disadvantages**:

```
✗ Range queries are inefficient
  Example: "Get users 1000-2000"
  → Must query ALL partitions (scattered)

✗ Adding/removing partitions is expensive
  Example: 4 partitions → 5 partitions
  → Most keys rehash to different partitions
  → Massive data movement

✗ Loses ordering information
```

**Rebalancing Problem**:

```
Before: 4 partitions
user_1 → hash=5 → 5%4=1 → Partition 1

After: Add 1 partition (now 5 total)
user_1 → hash=5 → 5%5=0 → Partition 0 (MOVED!)

Result: ~80% of data needs to move!
```

**When to Use**:

- Need even distribution
- Random access patterns (key-value lookups)
- No range queries needed
- Number of partitions is stable

**AWS Implementation**:

- **DynamoDB**: Uses hash-based partition keys
- **Kinesis**: Hash-based shard assignment
- **ElastiCache**: Hash-based key distribution

---

### 3. Consistent Hashing

**Concept**: Minimize data movement when adding/removing partitions.

**How It Works**:

**Step 1: Create Hash Ring**

```
Imagine a circle (0 to 2^32-1):

         0/2^32
          |
    2^30  |  2^31
       \  |  /
        \ | /
         \|/
    ------+------
         /|\
        / | \
       /  |  \
    2^29  |  2^28
          |
```

**Step 2: Place Servers on Ring**

```
hash(Server A) = 100 → Place at position 100
hash(Server B) = 500 → Place at position 500
hash(Server C) = 900 → Place at position 900

Ring:
0 ----100(A)---- 500(B)---- 900(C)---- 2^32(wraps to 0)
```

**Step 3: Place Data on Ring**

```
hash(key) = position on ring
Data stored on first server clockwise from position

Examples:
hash("user_1") = 50  → Stored on Server A (first clockwise)
hash("user_2") = 300 → Stored on Server A
hash("user_3") = 600 → Stored on Server B
hash("user_4") = 950 → Stored on Server C
hash("user_5") = 50  → Stored on Server A
```

**Visual**:

```
Ring positions:
0 ----100(A)---- 500(B)---- 900(C)---- 2^32

Data placement:
user_1(50) → A
user_2(300) → A
user_3(600) → B
user_4(950) → C
user_5(50) → A
```

**Adding a Server**:

```
Add Server D at position 700:

Before:
0 ----100(A)---- 500(B)---- 900(C)---- 2^32

After:
0 ----100(A)---- 500(B)---- 700(D)---- 900(C)---- 2^32

Data movement:
user_3(600) was on B, now on D (moved)
user_1(50) still on A (not moved)
user_2(300) still on A (not moved)
user_4(950) still on C (not moved)

Only data between 500-700 moves (from B to D)
~25% of data moves (vs 80% with simple hashing)
```

**Removing a Server**:

```
Remove Server B (position 500):

Before:
0 ----100(A)---- 500(B)---- 700(D)---- 900(C)---- 2^32

After:
0 ----100(A)---- 700(D)---- 900(C)---- 2^32

Data movement:
Data from B (300-500) moves to D
Other data stays in place
```

**Virtual Nodes (Improvement)**:

**Problem with Basic Consistent Hashing**:

```
If servers hash to close positions:
Server A: 100
Server B: 150
Server C: 900

Server A and B handle 50 units
Server C handles 850 units (uneven!)
```

**Solution: Virtual Nodes**:

```
Each physical server gets multiple positions on ring:

Server A: positions 100, 400, 800 (3 virtual nodes)
Server B: positions 200, 500, 900 (3 virtual nodes)
Server C: positions 300, 600, 950 (3 virtual nodes)

More even distribution!
```

**Implementation**:

```python
class ConsistentHash:
    def __init__(self, num_virtual_nodes=150):
        self.ring = {}  # position -> server
        self.sorted_keys = []
        self.num_virtual_nodes = num_virtual_nodes

    def add_server(self, server):
        for i in range(self.num_virtual_nodes):
            virtual_key = f"{server}:{i}"
            position = hash(virtual_key) % (2**32)
            self.ring[position] = server
            self.sorted_keys.append(position)
        self.sorted_keys.sort()

    def get_server(self, key):
        if not self.ring:
            return None

        position = hash(key) % (2**32)

        # Find first server clockwise
        for ring_position in self.sorted_keys:
            if ring_position >= position:
                return self.ring[ring_position]

        # Wrap around to first server
        return self.ring[self.sorted_keys[0]]

# Usage
ch = ConsistentHash()
ch.add_server("Server A")
ch.add_server("Server B")
ch.add_server("Server C")

server = ch.get_server("user_12345")  # Returns which server
```

**Advantages**:

```
✓ Minimal data movement when adding/removing servers
  (Only ~1/N of data moves when adding Nth server)
✓ Even distribution (with virtual nodes)
✓ Scalable
✓ Fault tolerant
```

**Disadvantages**:

```
✗ More complex than simple hashing
✗ Range queries still inefficient
✗ Need to maintain ring structure
```

**When to Use**:

- Distributed caches (Memcached, Redis)
- Load balancing
- CDN routing
- Systems with frequent scaling

**AWS Implementation**:

- **DynamoDB**: Uses consistent hashing internally
- **ElastiCache**: Redis cluster mode uses consistent hashing
- **CloudFront**: Uses consistent hashing for edge location routing

---

### 4. Geo-Based Partitioning

**Concept**: Partition data based on geographic location.

**Example**:

```
Partition 1: US users (data in us-east-1)
Partition 2: EU users (data in eu-west-1)
Partition 3: Asia users (data in ap-south-1)
```

**Routing**:

```python
def get_partition(user_location):
    if user_location in ["US", "CA", "MX"]:
        return "us_partition"
    elif user_location in ["UK", "DE", "FR"]:
        return "eu_partition"
    elif user_location in ["IN", "JP", "SG"]:
        return "asia_partition"
```

**Advantages**:

```
✓ Low latency (data close to users)
✓ Regulatory compliance (GDPR, data residency)
✓ Natural partitioning for global apps
```

**Disadvantages**:

```
✗ Uneven distribution (more US users than others)
✗ Cross-region queries are expensive
✗ Complex for users who travel
```

**When to Use**:

- Global applications
- Regulatory requirements
- Latency-sensitive applications

**AWS Implementation**:

- **DynamoDB Global Tables**: Geo-distributed partitions
- **Aurora Global Database**: Primary in one region, replicas in others
- **Route 53**: Geo-routing to nearest partition

---

## Secondary Indexes with Partitioning

### The Problem

```
Users partitioned by user_id:
Partition 1: user_id 1-1000
Partition 2: user_id 1001-2000
Partition 3: user_id 2001-3000

Query: "Find all users in city='NYC'"
Problem: Must scan ALL partitions (slow!)
```

### Solution 1: Local Secondary Index

**Concept**: Each partition maintains its own index.

```
Partition 1:
- Primary: user_id 1-1000
- Local index: city → [user_ids in this partition]

Partition 2:
- Primary: user_id 1001-2000
- Local index: city → [user_ids in this partition]

Partition 3:
- Primary: user_id 2001-3000
- Local index: city → [user_ids in this partition]
```

**Query Process**:

```
Query: "Find users in NYC"
1. Send query to ALL partitions
2. Each partition uses local index
3. Merge results

Partition 1 returns: [user_5, user_100]
Partition 2 returns: [user_1050, user_1200]
Partition 3 returns: [user_2100]

Final result: [user_5, user_100, user_1050, user_1200, user_2100]
```

**Pros**: Simple, consistent with primary data
**Cons**: Must query all partitions (scatter-gather)

### Solution 2: Global Secondary Index

**Concept**: Separate partitioning for the index.

```
Primary Data (partitioned by user_id):
Partition 1: user_id 1-1000
Partition 2: user_id 1001-2000
Partition 3: user_id 2001-3000

Global Index (partitioned by city):
Index Partition A: cities A-M
Index Partition B: cities N-Z

Index Partition A contains:
- NYC → [user_5, user_100, user_1050, user_2100]
- LA → [user_10, user_500, user_1500]

Index Partition B contains:
- Seattle → [user_20, user_300]
- Tokyo → [user_50, user_600]
```

**Query Process**:

```
Query: "Find users in NYC"
1. Determine index partition: hash("NYC") → Partition A
2. Query only Index Partition A
3. Get user IDs: [user_5, user_100, user_1050, user_2100]
4. Fetch full user data from primary partitions

Much faster! Only query relevant index partition.
```

**Pros**: Fast queries, only query relevant partition
**Cons**: Index can become inconsistent (eventual consistency)

**AWS Implementation**:

- **DynamoDB**: Supports both local and global secondary indexes

---

## Handling Hotspots

### What Are Hotspots?

**Definition**: One partition receives disproportionate traffic.

**Example**:

```
Social media app partitioned by user_id:

Normal user: 10 requests/second
Celebrity user: 1,000,000 requests/second

If celebrity on Partition 2:
Partition 1: 10,000 req/s (normal)
Partition 2: 1,000,000 req/s (HOTSPOT!)
Partition 3: 10,000 req/s (normal)
```

### Mitigation Strategies

#### 1. Add Random Suffix

```
Instead of: celebrity_id → Partition 2

Use: celebrity_id_0 → Partition 2
     celebrity_id_1 → Partition 5
     celebrity_id_2 → Partition 8

Spread celebrity data across multiple partitions
```

**Implementation**:

```python
def write_celebrity_post(celebrity_id, post):
    # Spread across 10 partitions
    suffix = random.randint(0, 9)
    key = f"{celebrity_id}_{suffix}"
    partition = get_partition(key)
    write(partition, key, post)

def read_celebrity_posts(celebrity_id):
    posts = []
    # Read from all 10 partitions
    for suffix in range(10):
        key = f"{celebrity_id}_{suffix}"
        partition = get_partition(key)
        posts.extend(read(partition, key))
    return posts
```

**Trade-off**: Reads become more expensive (must query multiple partitions)

#### 2. Dedicated Partition

```
Identify hot keys
Move to dedicated, more powerful partition

Celebrity users → High-performance partition
Normal users → Regular partitions
```

#### 3. Caching

```
Cache hot data in memory (Redis)
Reduce load on partition

Celebrity profile → Cached
1M reads → 1M cache hits, 0 partition hits
```

#### 4. Replication

```
Replicate hot partition more
Distribute reads across replicas

Partition 2 (hot): 5 read replicas
Partition 1 (normal): 1 read replica
```

---

## Rebalancing Partitions

### When to Rebalance

```
- Adding new partitions (scaling up)
- Removing partitions (scaling down)
- Partition becomes too large
- Uneven load distribution
```

### Strategies

#### 1. Fixed Number of Partitions

```
Create more partitions than nodes from the start

10 nodes, 1000 partitions
Each node handles 100 partitions

Add node → Move some partitions to new node
Remove node → Distribute its partitions to others
```

**Pros**: Simple, no rehashing
**Cons**: Need to choose partition count upfront

#### 2. Dynamic Partitioning

```
Split partitions when they grow too large
Merge partitions when they shrink

Partition size > 10GB → Split into 2
Partition size < 1GB → Merge with neighbor
```

**Pros**: Adapts to data size
**Cons**: More complex

#### 3. Proportional Partitioning

```
Number of partitions proportional to nodes

10 nodes → 100 partitions (10 per node)
20 nodes → 200 partitions (10 per node)

Add node → Create new partitions, split existing
```

**Pros**: Scales with cluster size
**Cons**: Partition size varies

### Rebalancing Process

```
1. Identify partitions to move
2. Copy data to new location
3. Update routing table
4. Redirect traffic to new location
5. Delete old data

Important: Do this gradually (avoid overwhelming network)
```

---

## Interview Tips

### How to Discuss Partitioning

1. **Clarify data size and access patterns**:

   ```
   "How much data are we storing?
   What queries will be common?
   Do we need range queries or just key-value lookups?"
   ```

2. **Choose partitioning strategy**:

   ```
   "I'll use hash-based partitioning because:
   - Even distribution is important
   - We don't need range queries
   - Primarily key-value lookups"
   ```

3. **Address hotspots**:

   ```
   "For celebrity users, we'll add a random suffix to spread
   their data across multiple partitions and use caching."
   ```

4. **Discuss rebalancing**:

   ```
   "When adding partitions, we'll use consistent hashing to
   minimize data movement. Only ~1/N of data needs to move."
   ```

5. **Consider secondary indexes**:
   ```
   "For queries by city, we'll use a global secondary index
   partitioned by city for fast lookups."
   ```

---

## Summary

| Strategy            | Distribution | Range Queries | Rebalancing | Use Case                  |
| ------------------- | ------------ | ------------- | ----------- | ------------------------- |
| **Range**           | Uneven       | Efficient     | Easy        | Time-series, ordered data |
| **Hash**            | Even         | Inefficient   | Hard        | Key-value, random access  |
| **Consistent Hash** | Even         | Inefficient   | Easy        | Caches, frequent scaling  |
| **Geo**             | Uneven       | N/A           | Medium      | Global apps, compliance   |

**Key Takeaways**:

1. Partition when single machine can't handle load
2. Choose strategy based on access patterns
3. Watch for hotspots and rebalance as needed
4. Use consistent hashing for frequent scaling
5. Consider secondary indexes for non-primary key queries

**AWS Services**:

- **DynamoDB**: Automatic hash-based partitioning
- **Kinesis**: Manual shard management
- **ElastiCache**: Consistent hashing in cluster mode
- **RDS**: Manual sharding (application-level)
