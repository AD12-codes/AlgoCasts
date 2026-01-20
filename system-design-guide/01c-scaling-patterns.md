# Scaling Patterns - Deep Dive

## Overview

Scaling is about handling increased load (more users, more data, more requests) while maintaining performance. There are two fundamental approaches: **Vertical Scaling** and **Horizontal Scaling**.

## Vertical Scaling (Scale Up)

### Definition

Adding more resources (CPU, RAM, disk) to a single machine.

### How It Works

```
Before: Server with 4 CPU cores, 16GB RAM
After:  Server with 16 CPU cores, 64GB RAM

Same machine, bigger specs.
```

### Detailed Example

```
E-commerce site handling 1000 req/sec:

Current:
- 4-core CPU @ 80% utilization
- 16GB RAM @ 70% utilization
- Response time: 100ms

Vertical scaling:
- Upgrade to 16-core CPU
- Upgrade to 64GB RAM
- Response time: 50ms (better performance)
- Can now handle 4000 req/sec
```

### Advantages

1. **Simplicity**:

   ```
   No code changes needed
   No distributed system complexity
   Same application architecture
   ```

2. **No Data Consistency Issues**:

   ```
   Single source of truth
   No replication lag
   No distributed transactions
   ACID guarantees maintained
   ```

3. **Lower Latency**:

   ```
   No network calls between components
   Everything in same memory space
   Faster inter-process communication
   ```

4. **Easier to Maintain**:
   ```
   One machine to monitor
   One machine to backup
   Simpler deployment
   ```

### Disadvantages

1. **Hard Limits**:

   ```
   Physical hardware has maximum capacity
   Largest AWS instance: 448 vCPUs, 24TB RAM (u-24tb1.metal)
   Eventually, you can't scale up anymore
   ```

2. **Single Point of Failure**:

   ```
   If the machine dies, entire system goes down
   No redundancy
   Higher risk
   ```

3. **Expensive**:

   ```
   Cost doesn't scale linearly
   2x resources might cost 3x or 4x

   Example AWS pricing:
   - t3.medium (2 vCPU, 4GB): $0.0416/hr
   - t3.2xlarge (8 vCPU, 32GB): $0.3328/hr (8x cost for 4x resources)
   ```

4. **Downtime During Upgrades**:

   ```
   Must stop server to upgrade hardware
   Requires maintenance window
   Service interruption
   ```

5. **Resource Waste**:
   ```
   If you need more CPU but not RAM, you still pay for both
   Can't scale resources independently
   ```

### When to Use Vertical Scaling

✅ **Good for**:

- Early-stage applications (simpler to start)
- Applications with single-threaded bottlenecks
- Databases that benefit from large memory (caching)
- When you haven't hit hardware limits yet
- Monolithic applications

❌ **Not good for**:

- Applications requiring high availability
- When you've hit hardware limits
- When cost becomes prohibitive
- Global applications needing geographic distribution

### AWS Services for Vertical Scaling

- **EC2**: Upgrade instance type (t3.medium → t3.2xlarge)
- **RDS**: Upgrade DB instance class
- **ElastiCache**: Upgrade cache node type

---

## Horizontal Scaling (Scale Out)

### Definition

Adding more machines to distribute the load.

### How It Works

```
Before: 1 server handling all requests

After:  3 servers sharing the load
        Each handles 1/3 of requests
```

### Detailed Example

```
E-commerce site handling 1000 req/sec:

Before:
- 1 server @ 80% CPU
- Response time: 100ms

After horizontal scaling:
- 3 servers @ 30% CPU each
- Load balancer distributes requests
- Response time: 100ms
- Can handle 3000+ req/sec
- If one server fails, others continue
```

### Advantages

1. **No Hard Limits**:

   ```
   Need more capacity? Add more servers
   Can scale to millions of requests
   Linear scaling (mostly)
   ```

2. **High Availability**:

   ```
   Multiple servers = redundancy
   If one fails, others take over
   Can do rolling updates with zero downtime
   ```

3. **Cost-Effective**:

   ```
   Use commodity hardware
   Pay for what you need
   Scale up during peak, scale down during off-peak

   Example:
   10 small instances often cheaper than 1 huge instance
   ```

4. **Geographic Distribution**:

   ```
   Place servers in multiple regions
   Serve users from nearest location
   Lower latency globally
   ```

5. **Fault Isolation**:
   ```
   One server's failure doesn't affect others
   Can isolate problematic requests
   Better resilience
   ```

### Disadvantages

1. **Complexity**:

   ```
   Need load balancer
   Need service discovery
   Need distributed monitoring
   More moving parts
   ```

2. **Data Consistency Challenges**:

   ```
   Multiple servers = multiple data copies
   Need replication strategy
   Eventual consistency issues
   Distributed transactions are hard
   ```

3. **Stateful Applications Are Hard**:

   ```
   User session on Server A
   Next request goes to Server B
   Server B doesn't have session data

   Solutions needed:
   - Sticky sessions
   - Shared session store (Redis)
   - Stateless design
   ```

4. **Network Overhead**:

   ```
   Servers communicate over network
   Network calls are slower than in-memory
   Potential network failures
   ```

5. **Operational Overhead**:
   ```
   More servers to monitor
   More servers to patch
   More servers to secure
   More complex deployment
   ```

### When to Use Horizontal Scaling

✅ **Good for**:

- Applications needing high availability
- Stateless applications (web servers, APIs)
- When you've hit vertical scaling limits
- Global applications
- Microservices architectures

❌ **Not good for**:

- Applications with heavy inter-server communication
- Single-threaded workloads
- When simplicity is more important than scale

### AWS Services for Horizontal Scaling

- **EC2 Auto Scaling**: Automatically add/remove instances
- **ELB (Elastic Load Balancer)**: Distribute traffic across instances
- **ECS/EKS**: Container orchestration for horizontal scaling
- **Lambda**: Automatic horizontal scaling (serverless)

---

## Horizontal Scaling Patterns

### 1. Stateless Application Servers

**Concept**: Application servers don't store any user-specific data locally.

**Architecture**:

```
         [Load Balancer]
              |
    +---------+---------+
    |         |         |
[Server 1] [Server 2] [Server 3]
    |         |         |
    +--------+---------+
             |
      [Shared State]
   (Redis, Database)
```

**How It Works**:

```
Request 1 from User A → Server 1
Request 2 from User A → Server 2 (different server, no problem!)

Both servers fetch user data from shared state store.
```

**Implementation**:

```
Bad (Stateful):
class Server:
    user_sessions = {}  # Stored in memory

    def handle_request(user_id, request):
        session = self.user_sessions[user_id]  # Only on this server!
        # Process request

Good (Stateless):
class Server:
    def handle_request(user_id, request):
        session = redis.get(f"session:{user_id}")  # Shared store
        # Process request
```

**AWS Implementation**:

```
- Application: EC2 instances in Auto Scaling Group
- Load Balancer: Application Load Balancer (ALB)
- Shared State: ElastiCache (Redis) or DynamoDB
```

---

### 2. Database Scaling

#### Read Replicas

**Concept**: Create read-only copies of the database to handle read traffic.

**Architecture**:

```
         [Application]
              |
      +-------+-------+
      |               |
   [Write]         [Reads]
      |               |
  [Primary DB]    [Replica 1]
      |           [Replica 2]
      |           [Replica 3]
      +------+--------+
           (Replication)
```

**How It Works**:

```
1. All writes go to primary database
2. Primary replicates changes to replicas (asynchronous)
3. Reads distributed across replicas
4. Can have multiple replicas for read scaling
```

**Replication Lag**:

```
Time  Primary    Replica 1   Replica 2
t0    X=1        X=1         X=1
t1    X=2        X=1         X=1        (write to primary)
t2    X=2        X=2         X=1        (replicated to R1)
t3    X=2        X=2         X=2        (replicated to R2)

Between t1-t3: Replicas have stale data (eventual consistency)
```

**Handling Replication Lag**:

```
Strategy 1 - Read from Primary for Critical Data:
if (critical_read):
    read_from_primary()
else:
    read_from_replica()

Strategy 2 - Read Your Writes:
After write, include version/timestamp
Read from replica that has at least that version

Strategy 3 - Sticky Sessions:
Route user to same replica for session duration
```

**AWS Implementation**:

- **RDS Read Replicas**: Up to 15 replicas
- **Aurora**: Up to 15 read replicas with < 10ms lag
- **DynamoDB**: Global tables with multi-region replication

#### Database Sharding (Horizontal Partitioning)

**Concept**: Split data across multiple database instances based on a key.

**Architecture**:

```
         [Application]
              |
      [Shard Router]
              |
    +---------+---------+
    |         |         |
[Shard 1]  [Shard 2]  [Shard 3]
Users      Users      Users
A-H        I-P        Q-Z
```

**Sharding Strategies**:

1. **Range-Based Sharding**:

   ```
   Shard 1: user_id 1-1000
   Shard 2: user_id 1001-2000
   Shard 3: user_id 2001-3000

   Pros: Simple, easy to add shards
   Cons: Uneven distribution (hot shards)
   ```

2. **Hash-Based Sharding**:

   ```
   shard = hash(user_id) % num_shards

   user_id=12345 → hash=987654 → 987654 % 3 = 0 → Shard 0

   Pros: Even distribution
   Cons: Hard to add shards (rehashing needed)
   ```

3. **Consistent Hashing**:

   ```
   (Covered in detail in separate file)

   Pros: Minimal data movement when adding/removing shards
   Cons: More complex implementation
   ```

4. **Geographic Sharding**:

   ```
   Shard 1: US users
   Shard 2: EU users
   Shard 3: Asia users

   Pros: Low latency for users
   Cons: Uneven distribution
   ```

**Challenges with Sharding**:

1. **Cross-Shard Queries**:

   ```
   Problem:
   SELECT * FROM users WHERE age > 25

   Must query all shards and merge results (slow!)

   Solution:
   Denormalize data or use separate analytics database
   ```

2. **Cross-Shard Joins**:

   ```
   Problem:
   User on Shard 1, Orders on Shard 2

   SELECT * FROM users JOIN orders ON users.id = orders.user_id

   Can't do efficient join across shards!

   Solution:
   - Shard both tables by same key (user_id)
   - Denormalize data
   - Do joins in application layer
   ```

3. **Rebalancing**:

   ```
   Adding new shard requires moving data

   Before: 3 shards
   After: 4 shards

   With hash sharding: ~25% of data moves
   With consistent hashing: ~1/4 of data moves (better)
   ```

**AWS Implementation**:

- **DynamoDB**: Automatic sharding (managed)
- **RDS**: Manual sharding (application-level)
- **Aurora**: Automatic storage sharding
- **DocumentDB**: Automatic sharding

---

### 3. Caching for Scale

**Concept**: Store frequently accessed data in fast memory to reduce database load.

**Cache Hierarchy**:

```
Client Request
    ↓
[CDN Cache] (edge locations)
    ↓ (cache miss)
[Application Cache] (Redis/Memcached)
    ↓ (cache miss)
[Database]
```

**Caching Patterns**:

1. **Cache-Aside (Lazy Loading)**:

   ```
   def get_user(user_id):
       # Try cache first
       user = cache.get(f"user:{user_id}")
       if user:
           return user  # Cache hit

       # Cache miss - fetch from DB
       user = db.query(f"SELECT * FROM users WHERE id={user_id}")

       # Store in cache for next time
       cache.set(f"user:{user_id}", user, ttl=3600)
       return user
   ```

   Pros: Only cache what's needed
   Cons: Cache miss penalty (extra latency)

2. **Write-Through**:

   ```
   def update_user(user_id, data):
       # Write to DB
       db.update(f"UPDATE users SET ... WHERE id={user_id}")

       # Update cache immediately
       cache.set(f"user:{user_id}", data, ttl=3600)
   ```

   Pros: Cache always consistent with DB
   Cons: Write latency (two operations)

3. **Write-Behind (Write-Back)**:

   ```
   def update_user(user_id, data):
       # Write to cache immediately
       cache.set(f"user:{user_id}", data)

       # Queue for async DB write
       queue.enqueue("db_write", user_id, data)
   ```

   Pros: Fast writes
   Cons: Risk of data loss if cache fails

**Cache Eviction Policies**:

```
LRU (Least Recently Used): Remove oldest accessed item
LFU (Least Frequently Used): Remove least accessed item
FIFO (First In First Out): Remove oldest added item
TTL (Time To Live): Remove after expiration
```

**AWS Implementation**:

- **CloudFront**: CDN caching at edge locations
- **ElastiCache**: Redis or Memcached clusters
- **DAX**: DynamoDB Accelerator (in-memory cache)

---

### 4. Asynchronous Processing

**Concept**: Offload time-consuming tasks to background workers.

**Architecture**:

```
[Client Request]
      ↓
[Web Server] → [Message Queue] → [Worker Servers]
      ↓                                ↓
[Quick Response]              [Process in Background]
```

**Example**:

```
Video Upload System:

Synchronous (Bad):
1. User uploads video
2. Server transcodes video (takes 5 minutes)
3. User waits 5 minutes
4. Server responds "Done!"

Asynchronous (Good):
1. User uploads video
2. Server stores video, adds job to queue
3. Server responds immediately "Processing..."
4. Worker picks up job, transcodes video
5. Worker updates status "Done!"
6. User polls or gets notification
```

**Implementation**:

```python
# Web Server
def upload_video(video_file):
    # Store video
    video_id = storage.save(video_file)

    # Queue processing job
    queue.publish("video_processing", {
        "video_id": video_id,
        "operations": ["transcode", "thumbnail", "metadata"]
    })

    # Return immediately
    return {"status": "processing", "video_id": video_id}

# Worker Server
def process_videos():
    while True:
        job = queue.consume("video_processing")
        video_id = job["video_id"]

        # Do time-consuming work
        transcode(video_id)
        generate_thumbnail(video_id)
        extract_metadata(video_id)

        # Update status
        db.update(f"UPDATE videos SET status='ready' WHERE id={video_id}")
```

**Benefits**:

- Improved user experience (fast response)
- Better resource utilization
- Can scale workers independently
- Fault tolerance (retry failed jobs)

**AWS Implementation**:

- **SQS**: Message queue service
- **SNS**: Pub/sub messaging
- **EventBridge**: Event bus
- **Step Functions**: Workflow orchestration
- **Lambda**: Serverless workers

---

## Scaling Decision Framework

### When to Scale Vertically

```
Current load < 50% of vertical limit
AND
Simplicity is important
AND
Single point of failure is acceptable
→ Scale Vertically
```

### When to Scale Horizontally

```
Approaching vertical limits
OR
High availability required
OR
Geographic distribution needed
OR
Cost optimization important
→ Scale Horizontally
```

### Hybrid Approach

```
Database: Vertical scaling (larger instance)
          + Read replicas (horizontal scaling for reads)
          + Sharding (horizontal scaling for writes)

Application: Horizontal scaling (multiple servers)
             Behind load balancer

Cache: Horizontal scaling (Redis cluster)

Background Jobs: Horizontal scaling (worker pool)
```

## Real-World Example: E-commerce Site

### Phase 1: Small (< 1000 users)

```
[Single Server]
- Web application
- Database
- All on one machine

Scaling: Vertical (upgrade server)
```

### Phase 2: Growing (1000-10000 users)

```
[Web Server] → [Database Server]

Scaling:
- Vertical scaling for database
- Add caching layer (Redis)
```

### Phase 3: Medium (10000-100000 users)

```
    [Load Balancer]
          |
    +-----+-----+
    |     |     |
[Web 1][Web 2][Web 3]
    |     |     |
    +-----+-----+
          |
    [Redis Cache]
          |
    [Primary DB] → [Read Replicas]
```

### Phase 4: Large (100000+ users)

```
[CDN (CloudFront)]
          |
    [Load Balancer]
          |
    [Auto Scaling Group]
    [Web Servers 1-N]
          |
    [ElastiCache Cluster]
          |
    [RDS Primary] → [Read Replicas 1-5]
          |
    [SQS] → [Worker Servers]
```

### Phase 5: Massive (Millions of users)

```
[Multi-Region Setup]

Region 1 (US):
- CloudFront
- ALB → Auto Scaling Group
- ElastiCache Cluster
- RDS Shards 1-3

Region 2 (EU):
- CloudFront
- ALB → Auto Scaling Group
- ElastiCache Cluster
- RDS Shards 4-6

[Route 53] → Geographic routing
```

## Interview Tips

1. **Start simple, then scale**:

   ```
   "I'll start with a single server, then add a load balancer
   and multiple application servers as traffic grows."
   ```

2. **Justify your choices**:

   ```
   "I'm choosing horizontal scaling for the web tier because:
   - We need high availability
   - Traffic is unpredictable
   - We can auto-scale based on demand"
   ```

3. **Discuss trade-offs**:

   ```
   "Vertical scaling is simpler but has limits. Horizontal scaling
   is more complex but provides better availability and no hard limits."
   ```

4. **Address bottlenecks**:
   ```
   "The database will become the bottleneck. I'll add read replicas
   for read scaling and consider sharding for write scaling."
   ```

## Summary

| Aspect           | Vertical Scaling        | Horizontal Scaling  |
| ---------------- | ----------------------- | ------------------- |
| **Approach**     | Bigger machine          | More machines       |
| **Limits**       | Hardware limits         | Virtually unlimited |
| **Availability** | Single point of failure | High availability   |
| **Complexity**   | Simple                  | Complex             |
| **Cost**         | Expensive at scale      | Cost-effective      |
| **Use Case**     | Databases, early stage  | Web servers, APIs   |

**Key Takeaway**: Start with vertical scaling for simplicity, move to horizontal scaling for availability and unlimited growth. Most systems use a hybrid approach.
