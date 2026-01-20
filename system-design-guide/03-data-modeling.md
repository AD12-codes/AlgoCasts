# Data Modeling & Storage - Deep Dive

## Overview

Data modeling is about **how you structure and store data** to meet your system's requirements. This is often a critical deep-dive area in interviews.

---

## SQL vs NoSQL - When to Use What

### SQL (Relational Databases)

**Characteristics**:

- Structured schema
- ACID transactions
- Relationships via foreign keys
- SQL query language
- Vertical scaling (traditionally)

**When to use**:

```
✓ Need ACID transactions
✓ Complex queries with joins
✓ Data has clear relationships
✓ Schema is stable
✓ Need strong consistency

Examples:
- Banking systems
- E-commerce orders
- User management
- Inventory systems
```

**Examples**: MySQL, PostgreSQL, Oracle, SQL Server

**AWS**: RDS, Aurora

---

### NoSQL Databases

#### Key-Value Stores

**Characteristics**:

- Simple key → value mapping
- Very fast lookups
- No complex queries
- Horizontal scaling

**When to use**:

```
✓ Simple access patterns (get/put by key)
✓ Need high performance
✓ Session storage
✓ Caching

Examples:
- User sessions
- Shopping carts
- Configuration data
```

**Examples**: Redis, DynamoDB, Riak

**AWS**: DynamoDB, ElastiCache (Redis)

---

#### Document Stores

**Characteristics**:

- Store JSON-like documents
- Flexible schema
- Query by fields within documents
- Horizontal scaling

**When to use**:

```
✓ Schema evolves frequently
✓ Hierarchical data
✓ Need flexibility
✓ Document-centric applications

Examples:
- Content management
- Product catalogs
- User profiles
- Blog posts
```

**Examples**: MongoDB, CouchDB, DocumentDB

**AWS**: DocumentDB

---

#### Column-Family Stores

**Characteristics**:

- Data stored in columns, not rows
- Optimized for writes
- Good for time-series data
- Horizontal scaling

**When to use**:

```
✓ Write-heavy workloads
✓ Time-series data
✓ Need high write throughput
✓ Analytics queries

Examples:
- IoT sensor data
- Log aggregation
- Time-series metrics
- Event tracking
```

**Examples**: Cassandra, HBase, ScyllaDB

**AWS**: Keyspaces (Cassandra)

---

#### Graph Databases

**Characteristics**:

- Store nodes and relationships
- Optimized for graph traversal
- Complex relationship queries

**When to use**:

```
✓ Highly connected data
✓ Relationship queries
✓ Social networks
✓ Recommendation engines

Examples:
- Social networks (friends of friends)
- Fraud detection
- Knowledge graphs
- Recommendation systems
```

**Examples**: Neo4j, Amazon Neptune

**AWS**: Neptune

---

## Database Internals (First Principles)

### How Databases Store Data

#### B-Trees (Used by most SQL databases)

**Structure**:

```
                [50]
               /    \
          [25]      [75]
         /   \      /   \
     [10] [30]  [60] [90]
```

**Characteristics**:

- Balanced tree structure
- Each node has multiple keys
- Good for range queries
- Optimized for disk reads

**Operations**:

```
Search: O(log n)
Insert: O(log n)
Delete: O(log n)
Range query: O(log n + k) where k = results
```

**Why it works**:

```
- Minimizes disk seeks
- Each node = one disk page
- Tree height is small (log n)
- Range queries are efficient (sequential)
```

**Example**:

```
Index on user_id:

Tree node (disk page):
[100, 200, 300, 400]
  |    |    |    |
  v    v    v    v
[Pointers to data pages]

Query: WHERE user_id = 250
1. Start at root
2. 250 > 200, < 300
3. Follow pointer
4. Find exact record
Total: ~3-4 disk reads
```

---

#### LSM Trees (Log-Structured Merge Trees)

**Used by**: Cassandra, HBase, RocksDB, LevelDB

**Structure**:

```
Writes → MemTable (in memory)
           ↓ (when full)
       SSTable (on disk, immutable)
           ↓ (periodic)
       Compaction (merge SSTables)
```

**How it works**:

```
Write:
1. Write to Write-Ahead Log (WAL) - durability
2. Write to MemTable (in-memory sorted structure)
3. Return success (fast!)
4. When MemTable full → flush to SSTable on disk

Read:
1. Check MemTable
2. Check SSTables (newest to oldest)
3. Merge results
```

**Characteristics**:

- Optimized for writes
- Writes are sequential (fast)
- Reads are slower (check multiple SSTables)
- Periodic compaction needed

**Why it's fast for writes**:

```
Traditional B-Tree write:
1. Find location (random disk seek)
2. Update page (random write)
3. Update index (more random writes)
Total: Multiple random disk I/O

LSM Tree write:
1. Append to log (sequential write)
2. Update memory (fast)
Total: One sequential write
```

**Trade-off**:

```
Writes: Very fast (sequential, in-memory)
Reads: Slower (check multiple SSTables)
Space: More disk usage (until compaction)

Good for: Write-heavy workloads
```

---

### Indexing Strategies

#### Primary Index

**What it is**: Index on primary key

**Example**:

```sql
CREATE TABLE users (
    id INT PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100)
);

-- Automatically creates index on id
```

**How it works**:

- Data is physically ordered by primary key
- Fast lookups by primary key
- One primary index per table

---

#### Secondary Index

**What it is**: Index on non-primary columns

**Example**:

```sql
CREATE INDEX idx_email ON users(email);

-- Query uses index
SELECT * FROM users WHERE email = 'user@example.com';
```

**How it works**:

```
Index structure:
email → primary key → data

'alice@example.com' → 123 → [user data]
'bob@example.com' → 456 → [user data]

Query process:
1. Look up email in index (fast)
2. Get primary key
3. Look up data by primary key
```

**Cost**:

- Slower writes (must update index)
- More storage
- Maintenance overhead

**When to use**:

- Frequent queries on that column
- Read-heavy workload
- Query performance is critical

---

#### Composite Index

**What it is**: Index on multiple columns

**Example**:

```sql
CREATE INDEX idx_user_date ON posts(user_id, created_at);

-- Efficient query
SELECT * FROM posts
WHERE user_id = 123
ORDER BY created_at DESC;
```

**How it works**:

```
Index is sorted by (user_id, created_at):

(user_id=100, created_at='2024-01-01')
(user_id=100, created_at='2024-01-02')
(user_id=101, created_at='2024-01-01')
(user_id=101, created_at='2024-01-03')
```

**Leftmost prefix rule**:

```
Index: (user_id, created_at)

✓ Can use for: WHERE user_id = 123
✓ Can use for: WHERE user_id = 123 AND created_at > '2024-01-01'
✗ Cannot use for: WHERE created_at > '2024-01-01' (no user_id)
```

---

#### Covering Index

**What it is**: Index contains all columns needed for query

**Example**:

```sql
CREATE INDEX idx_user_email_name ON users(email, name);

-- Query doesn't need to access table
SELECT name FROM users WHERE email = 'user@example.com';
```

**Benefit**: No need to access table data (index-only scan)

---

### Database Partitioning (Covered in detail in 01e-partitioning-sharding.md)

Quick recap of strategies:

1. **Range-based**: Partition by ranges (e.g., user_id 1-1000, 1001-2000)
2. **Hash-based**: Partition by hash(key) % num_partitions
3. **Consistent hashing**: Minimize data movement when scaling
4. **Geo-based**: Partition by geographic location

---

## Data Modeling Examples

### Example 1: E-commerce System

#### Requirements

- Users can place orders
- Orders contain multiple items
- Track inventory
- Order history

#### SQL Schema

```sql
-- Users table
CREATE TABLE users (
    id BIGINT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(100),
    created_at TIMESTAMP
);

-- Products table
CREATE TABLE products (
    id BIGINT PRIMARY KEY,
    name VARCHAR(255),
    description TEXT,
    price DECIMAL(10, 2),
    inventory_count INT,
    created_at TIMESTAMP
);

-- Orders table
CREATE TABLE orders (
    id BIGINT PRIMARY KEY,
    user_id BIGINT REFERENCES users(id),
    total_amount DECIMAL(10, 2),
    status VARCHAR(20), -- 'pending', 'paid', 'shipped', 'delivered'
    created_at TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_status (status)
);

-- Order items table
CREATE TABLE order_items (
    id BIGINT PRIMARY KEY,
    order_id BIGINT REFERENCES orders(id),
    product_id BIGINT REFERENCES products(id),
    quantity INT,
    price DECIMAL(10, 2), -- Price at time of order
    INDEX idx_order_id (order_id)
);
```

#### Key Design Decisions

**1. Denormalize price in order_items**:

```
Why: Product price may change, but order should reflect price at purchase time
Trade-off: Data duplication vs historical accuracy
```

**2. Separate order_items table**:

```
Why: One-to-many relationship (order has multiple items)
Alternative: Store items as JSON in orders table (NoSQL approach)
```

**3. Indexes**:

```
idx_user_id: For "show my orders" query
idx_status: For "show pending orders" query
idx_order_id: For joining order_items with orders
```

---

### Example 2: Social Media (NoSQL Approach)

#### Requirements

- Users can post updates
- Users can follow other users
- View personalized feed
- Like and comment on posts

#### DynamoDB Schema

**Users Table**:

```
Partition Key: user_id
Attributes: {
    user_id: "user_123",
    username: "alice",
    email: "alice@example.com",
    bio: "Software engineer",
    followers_count: 1000,
    following_count: 500
}
```

**Posts Table**:

```
Partition Key: user_id
Sort Key: created_at (timestamp)

Attributes: {
    user_id: "user_123",
    post_id: "post_456",
    created_at: 1234567890,
    content: "Hello world!",
    likes_count: 42,
    comments_count: 5
}

GSI: post_id (for direct post lookup)
```

**Follows Table**:

```
Partition Key: follower_id
Sort Key: followee_id

Attributes: {
    follower_id: "user_123",
    followee_id: "user_456",
    created_at: 1234567890
}

GSI: followee_id (to get followers of a user)
```

**Feed Table** (Pre-computed):

```
Partition Key: user_id
Sort Key: created_at

Attributes: {
    user_id: "user_123",
    post_id: "post_456",
    author_id: "user_789",
    created_at: 1234567890
}
```

#### Access Patterns

**1. Get user's posts**:

```
Query: Partition key = user_id
Sort: created_at DESC
Efficient: Single partition query
```

**2. Get user's feed**:

```
Query: Partition key = user_id from Feed table
Sort: created_at DESC
Efficient: Pre-computed, single partition
```

**3. Get post by ID**:

```
Query: GSI on post_id
Efficient: Direct lookup
```

**4. Get followers**:

```
Query: GSI on followee_id
Efficient: Single partition query
```

---

### Example 3: Time-Series Data (IoT Sensors)

#### Requirements

- Millions of sensors
- Each sensor sends data every minute
- Query recent data for a sensor
- Aggregate data for analytics

#### Schema Design

**Cassandra Schema**:

```cql
CREATE TABLE sensor_data (
    sensor_id TEXT,
    date DATE,
    timestamp TIMESTAMP,
    temperature FLOAT,
    humidity FLOAT,
    PRIMARY KEY ((sensor_id, date), timestamp)
) WITH CLUSTERING ORDER BY (timestamp DESC);
```

**Partition Key**: (sensor_id, date)

- Groups data by sensor and day
- Prevents hot partitions
- Enables efficient time-range queries

**Clustering Key**: timestamp

- Orders data within partition
- Efficient range queries

**Query Examples**:

```cql
-- Get today's data for sensor
SELECT * FROM sensor_data
WHERE sensor_id = 'sensor_123'
AND date = '2024-01-15'
ORDER BY timestamp DESC;

-- Get last hour of data
SELECT * FROM sensor_data
WHERE sensor_id = 'sensor_123'
AND date = '2024-01-15'
AND timestamp > '2024-01-15 10:00:00';
```

**Why this design**:

```
✓ Distributes load (partition by sensor and date)
✓ Efficient time-range queries (clustering by timestamp)
✓ Prevents unbounded partition growth (partition by date)
✓ Write-optimized (LSM tree)
```

---

## Data Modeling Best Practices

### 1. Design for Access Patterns

**Start with queries, not entities**:

```
Bad: "I have users, posts, and comments. Let me normalize them."
Good: "Users will query their feed. Let me optimize for that."
```

### 2. Denormalization is OK

**When to denormalize**:

```
✓ Read-heavy workload
✓ Reduce joins
✓ Improve performance
✓ Data doesn't change often

Example: Store username with post (avoid join with users table)
```

### 3. Choose the Right Database

**Decision tree**:

```
Need ACID transactions? → SQL
Need complex joins? → SQL
Need flexible schema? → NoSQL (Document)
Need high write throughput? → NoSQL (Column-family)
Need graph queries? → Graph DB
Need simple key-value? → Key-value store
```

### 4. Plan for Scale

**Considerations**:

```
- How will you partition?
- What are hot spots?
- How will you handle growth?
- What's the data retention policy?
```

---

## Interview Tips

### How to Approach Data Modeling

**1. Understand requirements**:

```
"What queries will be most common?"
"What's the read-to-write ratio?"
"Do we need transactions?"
"What's the expected scale?"
```

**2. Choose database type**:

```
"Based on the requirements, I'll use [SQL/NoSQL] because..."
```

**3. Design schema**:

```
"Here's my table structure..."
"I'm using this partition key because..."
"I'm adding this index for this query..."
```

**4. Explain trade-offs**:

```
"I'm denormalizing username to avoid joins, which means
we need to update it in multiple places if it changes,
but that's acceptable because usernames rarely change."
```

**5. Address scale**:

```
"When we reach X scale, we'll partition by..."
"To handle hot spots, we'll..."
```

---

## Summary

**Key Takeaways**:

1. Choose database based on access patterns and requirements
2. SQL for transactions and complex queries, NoSQL for scale and flexibility
3. Understand database internals (B-trees, LSM trees)
4. Design for your queries, not just your entities
5. Denormalization is a valid trade-off for performance
6. Plan for partitioning and scale from the start

**AWS Services**:

- **SQL**: RDS (MySQL, PostgreSQL), Aurora
- **Key-Value**: DynamoDB, ElastiCache
- **Document**: DocumentDB
- **Column-Family**: Keyspaces (Cassandra)
- **Graph**: Neptune
