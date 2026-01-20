# Scalability & Reliability Patterns

## Overview

Production systems must be **scalable** (handle growth) and **reliable** (handle failures). This section covers patterns for building robust systems.

---

## Reliability Patterns

### 1. Circuit Breaker

**Problem**: When a service fails, clients keep sending requests, making things worse.

**Solution**: Automatically stop sending requests to failing service.

**How it works**:
```
States:
1. CLOSED: Normal operation, requests flow through
2. OPEN: Service failing, reject requests immediately
3. HALF-OPEN: Test if service recovered

State transitions:
CLOSED → OPEN: After N failures
OPEN → HALF-OPEN: After timeout
HALF-OPEN → CLOSED: If test request succeeds
HALF-OPEN → OPEN: If test request fails
```

**Implementation**:
```python
class CircuitBreaker:
    def __init__(self, failure_threshold=5, timeout=60):
        self.failure_threshold = failure_threshold
        self.timeout = timeout
        self.failures = 0
        self.state = "CLOSED"
        self.last_failure_time = None
    
    def call(self, func, *args, **kwargs):
        if self.state == "OPEN":
            if time.now() - self.last_failure_time > self.timeout:
                self.state = "HALF-OPEN"
            else:
                raise CircuitBreakerOpen("Service unavailable")
        
        try:
            result = func(*args, **kwargs)
            self.on_success()
            return result
        except Exception as e:
            self.on_failure()
            raise e
    
    def on_success(self):
        self.failures = 0
        self.state = "CLOSED"
    
    def on_failure(self):
        self.failures += 1
        self.last_failure_time = time.now()
        if self.failures >= self.failure_threshold:
            self.state = "OPEN"
```

**Benefits**:
- Prevents cascading failures
- Fast failure (don't wait for timeout)
- Gives failing service time to recover

**AWS**: API Gateway has built-in circuit breaker

---

### 2. Bulkhead Pattern

**Problem**: One failing component brings down entire system.

**Solution**: Isolate resources so failure is contained.

**Analogy**: Ship bulkheads prevent entire ship from sinking if one compartment floods.

**Example**:
```python
# Bad: Shared thread pool
thread_pool = ThreadPool(100)  # All services share

def handle_request(service):
    thread_pool.submit(service.call)
    # If one service is slow, it uses all threads

# Good: Isolated thread pools
class ServiceClients:
    def __init__(self):
        self.user_service_pool = ThreadPool(30)
        self.payment_service_pool = ThreadPool(20)
        self.inventory_service_pool = ThreadPool(50)
    
    def call_user_service(self):
        self.user_service_pool.submit(...)
    
    # If user service is slow, only its 30 threads affected
    # Payment and inventory services still work
```

**Benefits**:
- Fault isolation
- Predictable resource allocation
- Prevents resource exhaustion

---

### 3. Retry with Exponential Backoff

**Problem**: Transient failures (network blip, temporary overload).

**Solution**: Retry with increasing delays.

**Implementation**:
```python
def retry_with_backoff(func, max_retries=3, base_delay=1):
    for attempt in range(max_retries):
        try:
            return func()
        except TransientError as e:
            if attempt == max_retries - 1:
                raise e
            
            # Exponential backoff: 1s, 2s, 4s, 8s...
            delay = base_delay * (2 ** attempt)
            
            # Add jitter to prevent thundering herd
            jitter = random.uniform(0, delay * 0.1)
            time.sleep(delay + jitter)
```

**Why exponential**:
```
Linear backoff: 1s, 2s, 3s, 4s
- Predictable, but may not give enough time

Exponential backoff: 1s, 2s, 4s, 8s
- Gives more time for recovery
- Reduces load on failing service
```

**Why jitter**:
```
Without jitter:
- 1000 clients all retry at same time
- Thundering herd problem

With jitter:
- Retries spread out over time
- Smoother load on service
```

**AWS**: SDK has built-in exponential backoff

---

### 4. Timeout Pattern

**Problem**: Waiting indefinitely for slow service.

**Solution**: Set timeouts for all external calls.

**Implementation**:
```python
import requests

# Bad: No timeout (can hang forever)
response = requests.get(url)

# Good: With timeout
try:
    response = requests.get(url, timeout=5)  # 5 seconds
except requests.Timeout:
    # Handle timeout
    return fallback_response()
```

**Timeout values**:
```
Fast operations (cache): 100ms
Database queries: 1-5 seconds
External APIs: 5-30 seconds
Batch jobs: Minutes to hours

Rule: Set timeout based on SLA and acceptable user wait time
```

---

### 5. Graceful Degradation

**Problem**: When dependency fails, entire system fails.

**Solution**: Provide reduced functionality instead of complete failure.

**Example - E-commerce**:
```python
def get_product_page(product_id):
    product = db.get_product(product_id)  # Critical
    
    try:
        recommendations = recommendation_service.get(product_id)
    except ServiceError:
        recommendations = []  # Degrade gracefully
    
    try:
        reviews = review_service.get(product_id)
    except ServiceError:
        reviews = []  # Degrade gracefully
    
    return render_page(product, recommendations, reviews)
    # Page still works without recommendations/reviews
```

**Levels of degradation**:
```
Level 1: Full functionality
Level 2: Core features only
Level 3: Read-only mode
Level 4: Static cached content
Level 5: Error page
```

---

### 6. Health Checks

**Problem**: Load balancer sends traffic to unhealthy servers.

**Solution**: Regular health checks to detect failures.

**Types**:

**Shallow health check**:
```python
@app.route('/health')
def health():
    return {'status': 'ok'}, 200
    # Just checks if server is responding
```

**Deep health check**:
```python
@app.route('/health')
def health():
    checks = {
        'database': check_database(),
        'cache': check_cache(),
        'disk_space': check_disk_space()
    }
    
    if all(checks.values()):
        return {'status': 'ok', 'checks': checks}, 200
    else:
        return {'status': 'unhealthy', 'checks': checks}, 503
```

**Best practices**:
```
- Health check should be fast (< 1 second)
- Don't check external dependencies (causes cascading failures)
- Return 200 for healthy, 503 for unhealthy
- Include timestamp and version info
```

**AWS**: ELB health checks, ECS health checks

---

## Scalability Patterns

### 1. Database Read Replicas

**Pattern**: Separate read and write traffic.

**Architecture**:
```
Writes → Primary DB
Reads → Read Replicas (multiple)
```

**Benefits**:
- Scale reads independently
- Reduce load on primary
- Geographic distribution

**Considerations**:
- Replication lag (eventual consistency)
- Read-after-write consistency issues

**AWS**: RDS Read Replicas, Aurora Replicas

---

### 2. Caching Layers

**Pattern**: Cache frequently accessed data in memory.

**Cache hierarchy**:
```
Client → CDN → Application Cache → Database
```

**Caching strategies**:

**Cache-Aside**:
```python
def get_user(user_id):
    # Check cache
    user = cache.get(f"user:{user_id}")
    if user:
        return user
    
    # Cache miss - query DB
    user = db.query(user_id)
    cache.set(f"user:{user_id}", user, ttl=3600)
    return user
```

**Write-Through**:
```python
def update_user(user_id, data):
    # Update DB
    db.update(user_id, data)
    # Update cache
    cache.set(f"user:{user_id}", data, ttl=3600)
```

**Write-Behind**:
```python
def update_user(user_id, data):
    # Update cache immediately
    cache.set(f"user:{user_id}", data)
    # Queue for async DB write
    queue.enqueue('db_write', user_id, data)
```

**AWS**: ElastiCache (Redis/Memcached), CloudFront (CDN)

---

### 3. Asynchronous Processing

**Pattern**: Offload time-consuming tasks to background workers.

**Architecture**:
```
Client → API Server → Message Queue → Workers
```

**Example**:
```python
# API Server
@app.route('/upload-video', methods=['POST'])
def upload_video():
    video_file = request.files['video']
    
    # Save video
    video_id = storage.save(video_file)
    
    # Queue processing job
    queue.publish('video_processing', {
        'video_id': video_id,
        'tasks': ['transcode', 'thumbnail', 'metadata']
    })
    
    return {'video_id': video_id, 'status': 'processing'}

# Worker
def process_videos():
    while True:
        job = queue.consume('video_processing')
        transcode_video(job['video_id'])
        generate_thumbnail(job['video_id'])
        extract_metadata(job['video_id'])
        db.update_status(job['video_id'], 'ready')
```

**Benefits**:
- Fast API responses
- Better resource utilization
- Can scale workers independently
- Fault tolerance (retry failed jobs)

**AWS**: SQS, SNS, Lambda, Step Functions

---

### 4. Database Connection Pooling

**Problem**: Creating DB connections is expensive.

**Solution**: Reuse connections from a pool.

**Implementation**:
```python
# Bad: Create new connection each time
def query_user(user_id):
    conn = create_db_connection()  # Expensive!
    result = conn.query(f"SELECT * FROM users WHERE id={user_id}")
    conn.close()
    return result

# Good: Use connection pool
pool = ConnectionPool(min_size=10, max_size=100)

def query_user(user_id):
    with pool.get_connection() as conn:
        result = conn.query(f"SELECT * FROM users WHERE id={user_id}")
        return result
    # Connection returned to pool automatically
```

**Configuration**:
```
min_size: Minimum connections (always open)
max_size: Maximum connections (prevent overload)
timeout: How long to wait for available connection

Example:
- 10 API servers
- Each has pool of 10 connections
- Total: 100 connections to database
```

**AWS**: RDS Proxy (managed connection pooling)

---

### 5. Rate Limiting

**Pattern**: Limit requests per user/IP to prevent abuse.

**Algorithms**: (See 06-common-problems.md for details)
- Token bucket
- Leaky bucket
- Fixed window
- Sliding window

**Benefits**:
- Prevent DoS attacks
- Ensure fair usage
- Protect backend services

**AWS**: API Gateway rate limiting

---

### 6. Auto-Scaling

**Pattern**: Automatically add/remove servers based on load.

**Metrics to scale on**:
```
- CPU utilization (> 70%)
- Memory utilization (> 80%)
- Request count (> 1000/sec)
- Queue depth (> 100 messages)
- Custom metrics
```

**Scaling policies**:

**Target tracking**:
```
Maintain CPU at 70%
- If CPU > 70% → Add servers
- If CPU < 70% → Remove servers
```

**Step scaling**:
```
CPU 70-80% → Add 1 server
CPU 80-90% → Add 2 servers
CPU > 90% → Add 4 servers
```

**Scheduled scaling**:
```
Scale up at 8 AM (business hours)
Scale down at 6 PM (off hours)
```

**AWS**: EC2 Auto Scaling, ECS Auto Scaling

---

## Monitoring & Observability

### Key Metrics

**The Four Golden Signals**:

1. **Latency**: How long requests take
   ```
   - p50 (median): 50% of requests
   - p95: 95% of requests
   - p99: 99% of requests
   
   Example:
   p50 = 100ms (half of requests < 100ms)
   p99 = 500ms (99% of requests < 500ms)
   ```

2. **Traffic**: How many requests
   ```
   - Requests per second
   - Bandwidth (MB/sec)
   - Active connections
   ```

3. **Errors**: How many requests fail
   ```
   - Error rate (%)
   - Error types (4xx, 5xx)
   - Failed transactions
   ```

4. **Saturation**: How full your resources are
   ```
   - CPU utilization (%)
   - Memory utilization (%)
   - Disk I/O
   - Network bandwidth
   ```

### Logging Best Practices

**Structured logging**:
```python
# Bad: Unstructured
logger.info(f"User {user_id} logged in from {ip}")

# Good: Structured (JSON)
logger.info("user_login", extra={
    'user_id': user_id,
    'ip_address': ip,
    'timestamp': time.now(),
    'user_agent': request.user_agent
})
```

**Log levels**:
```
DEBUG: Detailed info for debugging
INFO: General informational messages
WARN: Warning messages (potential issues)
ERROR: Error messages (handled errors)
FATAL: Critical errors (system crash)
```

**What to log**:
```
✓ Request/response (with request ID)
✓ Errors and exceptions
✓ Performance metrics
✓ Security events
✓ Business events

✗ Sensitive data (passwords, credit cards)
✗ Too much detail (every variable)
```

### Distributed Tracing

**Problem**: Hard to debug requests across multiple services.

**Solution**: Trace requests end-to-end with correlation IDs.

**Example**:
```
Request ID: abc123

Service A (API Gateway): 10ms
  ↓
Service B (User Service): 50ms
  ↓
Service C (Database): 30ms
  ↓
Service D (Cache): 5ms

Total: 95ms

Trace shows Service B is slowest
```

**AWS**: X-Ray

---

## Disaster Recovery

### RTO and RPO

**RTO (Recovery Time Objective)**:
- How long can you be down?
- Example: RTO = 1 hour (must recover within 1 hour)

**RPO (Recovery Point Objective)**:
- How much data can you lose?
- Example: RPO = 5 minutes (can lose up to 5 minutes of data)

### Backup Strategies

**Full backup**:
```
Backup entire database
Pros: Simple, complete
Cons: Slow, large storage
Frequency: Weekly
```

**Incremental backup**:
```
Backup only changes since last backup
Pros: Fast, small storage
Cons: Complex restore (need all incrementals)
Frequency: Daily
```

**Continuous backup**:
```
Backup every transaction (WAL shipping)
Pros: Minimal data loss (low RPO)
Cons: More complex
Frequency: Real-time
```

**AWS**: RDS automated backups, S3 versioning

### Multi-Region Deployment

**Active-Passive**:
```
Primary region: Handles all traffic
Secondary region: Standby (failover only)

Failover: Manual or automatic (Route 53)
RTO: Minutes to hours
RPO: Minutes (replication lag)
```

**Active-Active**:
```
Both regions handle traffic
Geographic routing (users go to nearest)

Failover: Automatic (remove failed region)
RTO: Seconds
RPO: Minimal (both regions active)
```

**AWS**: Route 53 failover, Aurora Global Database

---

## Interview Tips

### How to Discuss Reliability

**1. Identify failure points**:
```
"The database is a single point of failure. If it goes down,
the entire system is unavailable."
```

**2. Propose solutions**:
```
"I'll add a standby replica with automatic failover.
This gives us ~60 second RTO."
```

**3. Discuss trade-offs**:
```
"Synchronous replication gives us zero data loss but higher latency.
Asynchronous replication is faster but we might lose a few seconds
of data if the primary fails."
```

**4. Mention monitoring**:
```
"We'll monitor latency (p99), error rate, and CPU utilization.
Alert if p99 > 500ms or error rate > 1%."
```

---

## Summary

**Reliability Patterns**:
- Circuit Breaker: Stop calling failing services
- Bulkhead: Isolate failures
- Retry: Handle transient failures
- Timeout: Don't wait forever
- Graceful Degradation: Reduce functionality, don't fail completely

**Scalability Patterns**:
- Read Replicas: Scale reads
- Caching: Reduce database load
- Async Processing: Offload slow tasks
- Connection Pooling: Reuse connections
- Auto-Scaling: Add/remove servers automatically

**Monitoring**:
- Four Golden Signals: Latency, Traffic, Errors, Saturation
- Structured logging
- Distributed tracing

**Key Takeaway**: Production systems must handle failures gracefully and scale to meet demand. Design for failure from day one.
