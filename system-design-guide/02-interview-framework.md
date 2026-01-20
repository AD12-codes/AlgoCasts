# System Design Interview Framework

## The 5-Phase Approach

This framework ensures you cover all critical areas in a structured way during your 45-minute interview.

---

## Phase 1: Scope the Problem (5-10 minutes)

### Goal

Understand what you're building and define clear requirements.

### What to Do

#### A. Clarify Functional Requirements

**Ask questions like**:

```
- What are the core features we need to support?
- Who are the users? How many?
- What are the main use cases?
- What operations are most common?
- Are there any features we can descope for this exercise?
```

**Example - URL Shortener**:

```
You: "What are the core features?"
Interviewer: "Shorten URLs and redirect to original"

You: "Do we need custom short URLs?"
Interviewer: "Yes, optional"

You: "Do we need analytics (click tracking)?"
Interviewer: "Not for now, focus on core functionality"

You: "Do short URLs expire?"
Interviewer: "Good question - let's say they don't expire"
```

**Document the requirements**:

```
Functional Requirements:
1. Shorten long URL to short URL
2. Redirect short URL to original URL
3. Support custom short URLs (optional)
4. URLs don't expire
5. No analytics needed
```

#### B. Clarify Non-Functional Requirements (NFRs)

**The Critical Questions**:

1. **Scale**:

   ```
   - How many users?
   - How many requests per second?
   - How much data?
   - Read-heavy or write-heavy?
   ```

2. **Performance**:

   ```
   - What's acceptable latency?
   - Any SLAs we need to meet?
   ```

3. **Availability**:

   ```
   - How critical is uptime?
   - Can we have downtime for maintenance?
   ```

4. **Consistency**:
   ```
   - Is strong consistency required?
   - Can we tolerate eventual consistency?
   - What happens with stale data?
   ```

**Example - URL Shortener**:

```
You: "What's the expected scale?"
Interviewer: "100 million URLs shortened per month"

You: "What's the read-to-write ratio?"
Interviewer: "100:1 (read-heavy)"

You: "What latency is acceptable?"
Interviewer: "< 100ms for redirects"

You: "How critical is availability?"
Interviewer: "Very - this is a production service"

You: "If a URL is just shortened, is it okay if it takes a few seconds to be available globally?"
Interviewer: "Yes, eventual consistency is fine"
```

**Document the NFRs**:

```
Non-Functional Requirements:
- 100M URL shortens/month (~40 writes/sec)
- 10B redirects/month (~4000 reads/sec)
- Read-heavy (100:1 ratio)
- Latency: < 100ms for redirects
- High availability required
- Eventual consistency acceptable
```

#### C. State Your Assumptions

**Always state assumptions explicitly**:

```
"I'm assuming:
- Users are globally distributed
- We need to handle peak traffic (10x average)
- URLs are public (no authentication needed)
- We can use standard HTTP/HTTPS
- Short URLs are case-sensitive

Is that correct?"
```

### Common Mistakes in This Phase

❌ **Don't**:

- Jump straight to designing without clarifying
- Assume you know what the interviewer wants
- Skip non-functional requirements
- Be vague about scale

✅ **Do**:

- Ask clarifying questions
- Write down requirements
- Get explicit confirmation
- Validate assumptions

---

## Phase 2: Capacity Estimation (5 minutes)

### Goal

Use NFRs to do back-of-the-envelope calculations that justify your design.

### What to Calculate

#### A. Traffic Estimates

**Example - URL Shortener**:

```
Writes (URL shortening):
- 100M URLs/month
- 100M / (30 days * 24 hours * 3600 sec) = ~40 URLs/sec
- Peak (10x): 400 URLs/sec

Reads (Redirects):
- 100:1 read-to-write ratio
- 40 * 100 = 4,000 reads/sec
- Peak: 40,000 reads/sec
```

#### B. Storage Estimates

**Example - URL Shortener**:

```
Data per URL:
- Short URL: 7 characters = 7 bytes
- Original URL: ~500 bytes (average)
- Metadata (created_at, user_id): ~100 bytes
- Total: ~600 bytes per URL

Total storage:
- 100M URLs/month
- 600 bytes * 100M = 60 GB/month
- Over 5 years: 60 GB * 12 * 5 = 3.6 TB

With replication (3x): 10.8 TB
```

#### C. Bandwidth Estimates

**Example - URL Shortener**:

```
Write bandwidth:
- 40 URLs/sec * 600 bytes = 24 KB/sec (negligible)

Read bandwidth:
- 4,000 reads/sec * 600 bytes = 2.4 MB/sec
- Peak: 24 MB/sec
```

#### D. Memory/Cache Estimates

**Example - URL Shortener**:

```
Cache hot URLs (80/20 rule):
- 4,000 reads/sec * 86,400 sec/day = 345M requests/day
- 20% of URLs generate 80% of traffic
- Cache size: 345M * 0.2 * 600 bytes = 41 GB

Round up to 50 GB cache
```

### Template for Calculations

```
1. Traffic:
   - Writes/sec: X
   - Reads/sec: Y
   - Peak multiplier: Z

2. Storage:
   - Data per item: A bytes
   - Items per time period: B
   - Total: A * B
   - With replication: Total * replication_factor

3. Bandwidth:
   - Write: writes/sec * data_size
   - Read: reads/sec * data_size

4. Cache:
   - Hot data percentage: P%
   - Cache size: daily_requests * P * data_size
```

### Why This Matters

**These numbers drive your design**:

```
- 4,000 reads/sec → Need caching
- 3.6 TB storage → Need partitioning
- 100:1 read/write → Read replicas
- < 100ms latency → CDN/edge caching
```

---

## Phase 3: High-Level Architecture (10-15 minutes)

### Goal

Create a visual diagram showing major components and data flow.

### Components to Consider

#### Core Components

```
1. Client Layer:
   - Web browsers
   - Mobile apps
   - API clients

2. Load Balancing Layer:
   - Distribute traffic
   - Health checks
   - SSL termination

3. Application Layer:
   - Business logic
   - API servers
   - Stateless services

4. Caching Layer:
   - Reduce database load
   - Improve latency
   - Hot data storage

5. Data Layer:
   - Primary database
   - Read replicas
   - Data partitioning

6. Storage Layer:
   - Object storage
   - File storage
   - Blob storage

7. Async Processing:
   - Message queues
   - Background workers
   - Batch jobs
```

### Example - URL Shortener High-Level Design

```
[Clients: Web/Mobile/API]
         |
    [CDN/Edge Cache]
         |
   [Load Balancer]
         |
    +----+----+
    |         |
[API Servers] (Stateless, Auto-scaling)
    |         |
    +----+----+
         |
    [Redis Cache] (Hot URLs)
         |
    [Database Cluster]
    - Primary (Writes)
    - Read Replicas (Reads)
    - Partitioned by hash(short_url)
```

### Data Flow

**Write Flow (Shorten URL)**:

```
1. Client → Load Balancer → API Server
2. API Server generates short URL
3. API Server writes to Primary DB
4. Primary DB replicates to Read Replicas (async)
5. Return short URL to client
```

**Read Flow (Redirect)**:

```
1. Client → CDN (check cache)
2. If miss → Load Balancer → API Server
3. API Server checks Redis cache
4. If miss → Query Read Replica
5. Store in Redis cache
6. Return original URL
7. Client redirects
```

### Drawing Tips

**Keep it simple**:

```
✓ Use boxes for components
✓ Use arrows for data flow
✓ Label everything clearly
✓ Show replication/redundancy
✓ Indicate read vs write paths
```

**Don't**:

```
✗ Draw every detail
✗ Use complex notation
✗ Forget to label
✗ Make it cluttered
```

---

## Phase 4: Deep Dive (10-15 minutes)

### Goal

Zoom into 1-2 critical components and explain in detail.

### What to Deep Dive

**The interviewer will guide you, but common areas**:

#### A. Data Model

**Example - URL Shortener**:

```sql
Table: urls
- id: bigint (primary key)
- short_url: varchar(7) (unique index)
- original_url: varchar(2048)
- user_id: bigint (nullable)
- created_at: timestamp
- expires_at: timestamp (nullable)

Indexes:
- PRIMARY KEY (id)
- UNIQUE INDEX (short_url)
- INDEX (user_id) -- for user's URL history
```

**Explain choices**:

```
"I'm using short_url as a unique indexed column for fast lookups.
The primary key is a separate ID for internal use.
I'm indexing user_id to support 'show my URLs' feature efficiently."
```

#### B. Short URL Generation Algorithm

**Approach 1: Hash-based**:

```python
def shorten_url(original_url):
    # Hash the URL
    hash_value = md5(original_url).hexdigest()

    # Take first 7 characters
    short_url = base62_encode(hash_value[:7])

    # Check for collision
    while db.exists(short_url):
        # Add salt and retry
        hash_value = md5(original_url + random_salt()).hexdigest()
        short_url = base62_encode(hash_value[:7])

    return short_url
```

**Pros**: Deterministic, same URL → same short URL
**Cons**: Collision handling needed

**Approach 2: Counter-based**:

```python
def shorten_url(original_url):
    # Get next ID from distributed counter
    id = get_next_id()  # e.g., 12345

    # Convert to base62
    short_url = base62_encode(id)  # e.g., "3D7"

    return short_url

# Base62: [a-zA-Z0-9] = 62 characters
# 7 characters = 62^7 = 3.5 trillion URLs
```

**Pros**: No collisions, simple
**Cons**: Predictable, need distributed counter

**Distributed Counter Options**:

```
Option 1: Database auto-increment
- Simple but single point of failure
- Can use ranges per server

Option 2: Redis INCR
- Fast, atomic
- Need persistence

Option 3: Twitter Snowflake
- Distributed ID generation
- Timestamp + machine ID + sequence
```

#### C. Caching Strategy

**What to cache**:

```
- Hot URLs (20% generate 80% traffic)
- Recently created URLs
- Popular URLs
```

**Cache eviction**:

```
LRU (Least Recently Used):
- Remove least recently accessed
- Good for access patterns with temporal locality
```

**Cache size**:

```
From earlier calculation: 50 GB
Redis cluster: 5 nodes * 10 GB each
```

**Cache-aside pattern**:

```python
def get_original_url(short_url):
    # Check cache first
    original_url = redis.get(f"url:{short_url}")
    if original_url:
        return original_url  # Cache hit

    # Cache miss - query database
    original_url = db.query(
        "SELECT original_url FROM urls WHERE short_url = ?",
        short_url
    )

    # Store in cache (TTL = 1 hour)
    redis.setex(f"url:{short_url}", 3600, original_url)

    return original_url
```

#### D. Database Partitioning

**Why partition**:

```
- 3.6 TB data over 5 years
- Single DB can't handle 4,000 reads/sec
```

**Partitioning strategy**:

```
Hash-based on short_url:

partition = hash(short_url) % num_partitions

4 partitions:
- Partition 0: short_urls with hash % 4 = 0
- Partition 1: short_urls with hash % 4 = 1
- Partition 2: short_urls with hash % 4 = 2
- Partition 3: short_urls with hash % 4 = 3

Each partition:
- 1 Primary
- 2 Read Replicas
```

### How to Approach Deep Dive

**Structure your explanation**:

```
1. State the problem
   "We need to generate unique short URLs efficiently"

2. Present options
   "We could use hashing or a counter-based approach"

3. Compare trade-offs
   "Hashing is deterministic but needs collision handling.
    Counter is simple but needs distributed coordination."

4. Make a choice
   "I'll use counter-based with Twitter Snowflake because..."

5. Explain implementation
   [Show code or algorithm]
```

---

## Phase 5: Bottlenecks & Failures (5-10 minutes)

### Goal

Identify weaknesses and propose solutions.

### A. Identify Bottlenecks

**Common bottlenecks**:

1. **Database**:

   ```
   Problem: Single primary can't handle write load
   Solution: Partition database, use write-through cache
   ```

2. **Cache**:

   ```
   Problem: Cache eviction causes DB spikes
   Solution: Increase cache size, use cache warming
   ```

3. **Network**:

   ```
   Problem: High bandwidth for popular URLs
   Solution: CDN for edge caching
   ```

4. **Single Point of Failure**:
   ```
   Problem: Load balancer fails → entire system down
   Solution: Multiple load balancers, health checks
   ```

### B. Failure Scenarios

**For each component, ask "What if it fails?"**

#### Database Primary Fails

```
Problem: Can't accept writes

Solution:
1. Detect failure (heartbeat timeout)
2. Promote read replica to primary (failover)
3. Update load balancer routing
4. Downtime: ~30-60 seconds

Prevention:
- Use managed DB with auto-failover (RDS Multi-AZ)
- Regular backups
- Monitoring and alerts
```

#### Cache Fails

```
Problem: All requests hit database (thundering herd)

Solution:
1. Circuit breaker pattern
2. Rate limiting to database
3. Graceful degradation (slower but functional)

Prevention:
- Redis cluster with replication
- Cache warming on startup
- Backup cache tier
```

#### API Server Fails

```
Problem: Reduced capacity

Solution:
1. Load balancer detects failure (health check)
2. Stops routing to failed server
3. Auto-scaling adds new server
4. No user impact (other servers handle load)

Prevention:
- Multiple servers (redundancy)
- Auto-scaling
- Health checks
```

#### Network Partition

```
Problem: Data centers can't communicate

Solution:
1. Each DC operates independently
2. Eventual consistency when partition heals
3. Conflict resolution for duplicate short URLs

Prevention:
- Multi-region deployment
- Geo-routing to nearest DC
- Conflict-free design (unique ID generation per DC)
```

### C. Monitoring & Observability

**What to monitor**:

```
Metrics:
- Request rate (QPS)
- Latency (p50, p95, p99)
- Error rate
- Cache hit rate
- Database connection pool
- Replication lag

Alerts:
- Latency > 100ms
- Error rate > 1%
- Cache hit rate < 80%
- Replication lag > 5 seconds
- Disk usage > 80%

Logging:
- Request logs (for debugging)
- Error logs (for troubleshooting)
- Audit logs (for security)

Tracing:
- Distributed tracing (see request flow)
- Identify slow components
```

**AWS Tools**:

```
- CloudWatch: Metrics and alarms
- X-Ray: Distributed tracing
- CloudWatch Logs: Centralized logging
- CloudWatch Dashboards: Visualization
```

---

## Time Management

### 45-Minute Breakdown

```
0-10 min:  Phase 1 (Requirements) + Phase 2 (Capacity)
10-25 min: Phase 3 (High-Level Design)
25-40 min: Phase 4 (Deep Dive)
40-45 min: Phase 5 (Bottlenecks/Failures)
```

### If Running Out of Time

**Prioritize**:

```
1. Complete high-level design (must have)
2. At least one deep dive (show depth)
3. Mention bottlenecks (show production thinking)
4. Skip less critical details
```

**Communicate**:

```
"I'm running short on time. Let me quickly cover the caching strategy,
then we can discuss failure scenarios if we have time."
```

---

## Communication Tips

### Think Out Loud

**Bad**:

```
[Silent for 2 minutes]
[Draws diagram]
"Here's my design"
```

**Good**:

```
"I'm thinking about the data flow. Users will send requests to a load balancer,
which distributes to API servers. The API servers will check a cache first,
then hit the database if needed. Let me draw this out..."
```

### Explain Trade-offs

**Always explain WHY**:

```
"I'm choosing asynchronous replication over synchronous because:
- Lower latency (don't wait for replicas)
- Higher availability (don't depend on replicas)
- Trade-off: Potential for stale reads, but that's acceptable for this use case"
```

### Ask for Feedback

**Checkpoints**:

```
"Does this approach make sense so far?"
"Is there a specific area you'd like me to dive deeper into?"
"Am I on the right track?"
```

### Handle Hints

**Interviewer gives hint**:

```
Interviewer: "What about caching?"

Good response:
"Great point! Yes, caching would significantly reduce database load.
Let me add a Redis cache layer here..."

Bad response:
[Ignore hint and continue]
```

---

## Summary Checklist

Before ending, ensure you've covered:

```
✓ Functional requirements clearly defined
✓ Non-functional requirements (scale, latency, consistency)
✓ Back-of-the-envelope calculations
✓ High-level architecture diagram
✓ Data model explained
✓ At least one algorithm/component in detail
✓ Bottlenecks identified
✓ Failure scenarios addressed
✓ Trade-offs explained
✓ Monitoring mentioned
```

**Final Statement**:

```
"To summarize, we have a scalable URL shortener that:
- Handles 4,000 reads/sec with caching and read replicas
- Generates unique short URLs using a distributed counter
- Provides < 100ms latency with CDN and Redis
- Is highly available with multi-region deployment
- Monitors key metrics and handles failures gracefully

Are there any areas you'd like me to elaborate on?"
```
