# Common System Design Problems - Solutions

## Problem 1: URL Shortener (TinyURL)

### Requirements
**Functional**:
- Shorten long URL to short URL
- Redirect short URL to original
- Custom short URLs (optional)
- Analytics (optional)

**Non-Functional**:
- 100M URLs shortened/month
- 100:1 read:write ratio
- Low latency (< 100ms)
- High availability

### Capacity Estimation
```
Traffic:
- Writes: 100M/month ÷ 2.6M = 40/sec
- Reads: 40 × 100 = 4,000/sec
- Peak: 40,000 reads/sec

Storage (5 years):
- URLs: 100M × 12 × 5 = 6B
- Size: 6B × 500 bytes = 3 TB

Cache:
- Hot URLs (20%): 50 GB
```

### High-Level Design
```
[Client]
    ↓
[CDN/CloudFront]
    ↓
[Load Balancer]
    ↓
[API Servers] ←→ [Redis Cache]
    ↓
[Database Cluster]
- Primary (writes)
- Read Replicas (reads)
```

### Data Model
```sql
Table: urls
- id: bigint (PK)
- short_code: varchar(7) (unique)
- original_url: varchar(2048)
- user_id: bigint
- created_at: timestamp
- clicks: bigint

Index: short_code (unique)
```

### Short URL Generation
```python
def generate_short_url():
    # Base62: [a-zA-Z0-9] = 62 chars
    # 7 chars = 62^7 = 3.5 trillion URLs
    
    id = get_next_id()  # Distributed counter
    short_code = base62_encode(id)
    return short_code

def base62_encode(num):
    chars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
    result = ""
    while num > 0:
        result = chars[num % 62] + result
        num //= 62
    return result.zfill(7)
```

### API Design
```
POST /api/shorten
Request: {"url": "https://example.com/very/long/url"}
Response: {"short_url": "https://tiny.url/abc123"}

GET /{short_code}
Response: 302 Redirect to original URL
```

### AWS Architecture
```
- Route 53: DNS
- CloudFront: CDN for caching redirects
- ALB: Load balancing
- ECS/Fargate: API servers
- ElastiCache: Redis for hot URLs
- Aurora: Database (primary + replicas)
- DynamoDB: Alternative for URLs table
```

---

## Problem 2: Rate Limiter

### Requirements
**Functional**:
- Limit requests per user/IP
- Different limits for different APIs
- Return 429 when limit exceeded

**Non-Functional**:
- Low latency (< 10ms overhead)
- Distributed (multiple servers)
- Accurate (no false positives)

### Algorithms

#### 1. Token Bucket
```python
class TokenBucket:
    def __init__(self, capacity, refill_rate):
        self.capacity = capacity
        self.tokens = capacity
        self.refill_rate = refill_rate  # tokens/second
        self.last_refill = time.now()
    
    def allow_request(self):
        self.refill()
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False
    
    def refill(self):
        now = time.now()
        elapsed = now - self.last_refill
        tokens_to_add = elapsed * self.refill_rate
        self.tokens = min(self.capacity, self.tokens + tokens_to_add)
        self.last_refill = now
```

#### 2. Sliding Window Log
```python
class SlidingWindowLog:
    def __init__(self, limit, window_seconds):
        self.limit = limit
        self.window = window_seconds
        self.requests = []  # timestamps
    
    def allow_request(self):
        now = time.now()
        
        # Remove old requests
        cutoff = now - self.window
        self.requests = [r for r in self.requests if r > cutoff]
        
        if len(self.requests) < self.limit:
            self.requests.append(now)
            return True
        return False
```

#### 3. Fixed Window Counter (Redis)
```python
def rate_limit(user_id, limit, window_seconds):
    key = f"rate_limit:{user_id}:{current_window()}"
    
    count = redis.incr(key)
    if count == 1:
        redis.expire(key, window_seconds)
    
    return count <= limit

def current_window():
    return int(time.now() / window_seconds)
```

### Distributed Rate Limiting
```
Use Redis with Lua script (atomic):

local key = KEYS[1]
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])

local current = redis.call('INCR', key)
if current == 1 then
    redis.call('EXPIRE', key, window)
end

if current > limit then
    return 0
else
    return 1
end
```

### AWS Architecture
```
- API Gateway: Built-in rate limiting
- Lambda: Rate limit logic
- ElastiCache (Redis): Distributed counters
- DynamoDB: Alternative for counters
```

---

## Problem 3: Distributed Cache

### Requirements
**Functional**:
- Get/Set key-value pairs
- Eviction policy (LRU)
- TTL support

**Non-Functional**:
- Low latency (< 1ms)
- High throughput (100K ops/sec)
- Scalable (add/remove nodes)

### Design

#### Consistent Hashing
```python
class ConsistentHash:
    def __init__(self, nodes, virtual_nodes=150):
        self.ring = {}
        self.sorted_keys = []
        self.virtual_nodes = virtual_nodes
        
        for node in nodes:
            self.add_node(node)
    
    def add_node(self, node):
        for i in range(self.virtual_nodes):
            key = hash(f"{node}:{i}")
            self.ring[key] = node
            self.sorted_keys.append(key)
        self.sorted_keys.sort()
    
    def get_node(self, key):
        hash_key = hash(key)
        for ring_key in self.sorted_keys:
            if ring_key >= hash_key:
                return self.ring[ring_key]
        return self.ring[self.sorted_keys[0]]
```

#### LRU Cache
```python
class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.cache = {}  # key -> node
        self.head = Node(0, 0)  # dummy
        self.tail = Node(0, 0)  # dummy
        self.head.next = self.tail
        self.tail.prev = self.head
    
    def get(self, key):
        if key in self.cache:
            node = self.cache[key]
            self.remove(node)
            self.add_to_head(node)
            return node.value
        return None
    
    def put(self, key, value):
        if key in self.cache:
            self.remove(self.cache[key])
        
        node = Node(key, value)
        self.cache[key] = node
        self.add_to_head(node)
        
        if len(self.cache) > self.capacity:
            lru = self.tail.prev
            self.remove(lru)
            del self.cache[lru.key]
```

### Replication Strategy
```
Primary-Replica:
- Write to primary
- Async replicate to replicas
- Read from any replica

Multi-Primary:
- Write to any node
- Conflict resolution needed
```

### AWS Architecture
```
- ElastiCache (Redis): Managed cache
  - Cluster mode: Sharding + replication
  - Non-cluster: Single node or primary-replica
- CloudFront: CDN caching
```

---

## Problem 4: News Feed (Facebook/Twitter)

### Requirements
**Functional**:
- Post updates
- View personalized feed
- Follow/unfollow users

**Non-Functional**:
- 500M DAU
- Fast feed generation (< 200ms)
- Eventual consistency okay

### Capacity Estimation
```
Traffic:
- Posts: (500M × 1) / 86,400 = 5,800/sec
- Feed views: (500M × 10) / 86,400 = 58,000/sec

Storage (1 year):
- Posts: 500M × 365 = 182B posts
- Size: 182B × 500 bytes = 91 TB
```

### Approaches

#### 1. Pull Model (Fan-out on Read)
```
When user views feed:
1. Get list of followees
2. Fetch recent posts from each followee
3. Merge and sort by timestamp
4. Return top N

Pros: Fast writes
Cons: Slow reads (query many users)
```

#### 2. Push Model (Fan-out on Write)
```
When user posts:
1. Get list of followers
2. Insert post into each follower's feed
3. Store in pre-computed feed table

When user views feed:
1. Read from pre-computed feed
2. Return immediately

Pros: Fast reads
Cons: Slow writes (celebrity problem)
```

#### 3. Hybrid Model
```
Normal users: Push model
Celebrities: Pull model

When viewing feed:
1. Get pre-computed feed (push)
2. Fetch celebrity posts (pull)
3. Merge and return
```

### Data Model
```sql
Table: posts
- id: bigint
- user_id: bigint
- content: text
- created_at: timestamp

Table: follows
- follower_id: bigint
- followee_id: bigint

Table: feeds (pre-computed)
- user_id: bigint
- post_id: bigint
- created_at: timestamp

Index: (user_id, created_at) for fast feed retrieval
```

### Feed Generation
```python
def generate_feed(user_id, limit=20):
    # Get pre-computed feed (push)
    feed_posts = db.query("""
        SELECT post_id FROM feeds
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT ?
    """, user_id, limit)
    
    # Get celebrity posts (pull)
    celebrity_followees = get_celebrity_followees(user_id)
    celebrity_posts = []
    for celeb in celebrity_followees:
        posts = get_recent_posts(celeb, limit)
        celebrity_posts.extend(posts)
    
    # Merge and sort
    all_posts = merge_sort(feed_posts, celebrity_posts)
    return all_posts[:limit]
```

### AWS Architecture
```
- DynamoDB: Posts, follows, feeds
- ElastiCache: Cache hot feeds
- SQS: Queue for fan-out writes
- Lambda: Process fan-out workers
- S3: Media storage
- CloudFront: CDN for media
```

---

## Problem 5: Chat System (WhatsApp/Slack)

### Requirements
**Functional**:
- 1-on-1 chat
- Group chat
- Online status
- Message history

**Non-Functional**:
- 50M DAU
- Real-time delivery
- Message persistence
- High availability

### Capacity Estimation
```
Traffic:
- Messages: (50M × 40) / 86,400 = 23,000/sec
- Peak: 115,000/sec

Concurrent connections:
- Online users: 50M × 10% = 5M
- WebSocket connections: 5M

Storage (1 year):
- Messages: 50M × 40 × 365 = 730B
- Size: 730B × 100 bytes = 73 TB
```

### High-Level Design
```
[Clients]
    ↓
[WebSocket Gateway]
    ↓
[Chat Servers] ←→ [Redis (Presence)]
    ↓
[Message Queue]
    ↓
[Message Service] → [Database]
                  → [Push Notifications]
```

### WebSocket Connection
```python
# Server
async def handle_connection(websocket, user_id):
    # Register connection
    connections[user_id] = websocket
    redis.set(f"presence:{user_id}", "online")
    
    try:
        async for message in websocket:
            await handle_message(user_id, message)
    finally:
        # Cleanup
        del connections[user_id]
        redis.set(f"presence:{user_id}", "offline")
```

### Message Flow
```
1. User A sends message to User B
2. Message → WebSocket Gateway
3. Gateway → Message Service
4. Message Service:
   - Save to database
   - Publish to queue
5. If User B online:
   - Deliver via WebSocket
6. If User B offline:
   - Send push notification
```

### Data Model
```sql
Table: messages
- id: bigint
- conversation_id: bigint
- sender_id: bigint
- content: text
- created_at: timestamp
- delivered_at: timestamp
- read_at: timestamp

Table: conversations
- id: bigint
- type: enum('direct', 'group')
- created_at: timestamp

Table: participants
- conversation_id: bigint
- user_id: bigint
```

### Group Chat
```python
def send_group_message(group_id, sender_id, message):
    # Save message
    msg_id = db.insert_message(group_id, sender_id, message)
    
    # Get all participants
    participants = db.get_participants(group_id)
    
    # Send to each participant
    for user_id in participants:
        if user_id != sender_id:
            send_to_user(user_id, msg_id)

def send_to_user(user_id, msg_id):
    if is_online(user_id):
        websocket = connections[user_id]
        websocket.send(msg_id)
    else:
        send_push_notification(user_id, msg_id)
```

### AWS Architecture
```
- API Gateway WebSocket: WebSocket connections
- Lambda: Message handlers
- DynamoDB: Messages, conversations
- ElastiCache: Presence, online users
- SNS: Push notifications
- S3: Media messages
```

---

## Problem 6: Video Streaming (YouTube/Netflix)

### Requirements
**Functional**:
- Upload videos
- Stream videos
- Multiple quality levels
- Recommendations

**Non-Functional**:
- 100M DAU
- Low latency streaming
- High availability
- Global distribution

### Capacity Estimation
```
Traffic:
- Uploads: (100M × 1%) / 86,400 = 12/sec
- Views: (100M × 5) / 86,400 = 5,800/sec

Storage (1 year):
- Videos: 12/sec × 31.5M sec = 378M videos
- Size: 378M × 50 MB = 18.9 PB

Bandwidth:
- Upload: 12 × 50 MB = 600 MB/sec
- Download: 5,800 × 50 MB = 290 GB/sec
```

### High-Level Design
```
Upload Flow:
[Client] → [Upload Service] → [S3]
                ↓
        [Transcoding Queue]
                ↓
        [Transcoding Workers]
                ↓
        [S3 (Multiple Qualities)]
                ↓
        [CloudFront CDN]

Streaming Flow:
[Client] → [CDN] → [Origin (S3)]
```

### Video Processing
```python
def process_video(video_id):
    # Download original
    original = s3.download(f"uploads/{video_id}")
    
    # Transcode to multiple qualities
    qualities = [
        ("1080p", "1920x1080", "5000k"),
        ("720p", "1280x720", "2500k"),
        ("480p", "854x480", "1000k"),
        ("360p", "640x360", "500k")
    ]
    
    for name, resolution, bitrate in qualities:
        transcoded = transcode(original, resolution, bitrate)
        s3.upload(f"videos/{video_id}/{name}.mp4", transcoded)
    
    # Generate thumbnail
    thumbnail = extract_frame(original, "00:00:01")
    s3.upload(f"thumbnails/{video_id}.jpg", thumbnail)
    
    # Update database
    db.update(f"UPDATE videos SET status='ready' WHERE id={video_id}")
```

### Adaptive Bitrate Streaming (HLS/DASH)
```
Segment video into chunks:
- video_1080p_0.ts (10 seconds)
- video_1080p_1.ts (10 seconds)
- video_720p_0.ts (10 seconds)
- video_720p_1.ts (10 seconds)

Manifest file (playlist.m3u8):
#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080
1080p/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720
720p/playlist.m3u8

Client adapts quality based on bandwidth
```

### AWS Architecture
```
- S3: Video storage
- CloudFront: CDN for streaming
- MediaConvert: Video transcoding
- SQS: Transcoding queue
- Lambda: Trigger transcoding
- DynamoDB: Video metadata
- ElastiCache: Cache metadata
```

---

## Summary Table

| Problem | Key Challenge | Solution Pattern | AWS Services |
|---------|--------------|------------------|--------------|
| **URL Shortener** | Unique ID generation | Counter + Base62 | DynamoDB, CloudFront |
| **Rate Limiter** | Distributed counting | Redis + Lua | API Gateway, ElastiCache |
| **Distributed Cache** | Consistent hashing | Virtual nodes | ElastiCache |
| **News Feed** | Celebrity problem | Hybrid push/pull | DynamoDB, SQS, Lambda |
| **Chat System** | Real-time delivery | WebSockets | API Gateway WS, DynamoDB |
| **Video Streaming** | Bandwidth | CDN + ABR | S3, CloudFront, MediaConvert |

**Interview Tip**: For each problem, follow the 5-phase framework:
1. Clarify requirements
2. Capacity estimation
3. High-level design
4. Deep dive (algorithm/data model)
5. Bottlenecks and failures
