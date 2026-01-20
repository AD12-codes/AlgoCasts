# Capacity Estimation & Back-of-the-Envelope Calculations

## Overview

Capacity estimation demonstrates **quantitative thinking** - a key skill for senior engineers. These calculations justify your design decisions and show you understand scale.

## Numbers Every Engineer Should Know

### Latency Numbers (2024)

```
L1 cache reference:                 0.5 ns
Branch mispredict:                  5 ns
L2 cache reference:                 7 ns
Mutex lock/unlock:                  100 ns
Main memory reference:              100 ns
Compress 1KB with Snappy:           10,000 ns = 10 µs
Send 2KB over 1 Gbps network:       20,000 ns = 20 µs
Read 1 MB sequentially from memory: 250,000 ns = 250 µs
Round trip within same datacenter:  500,000 ns = 500 µs
Disk seek:                          10,000,000 ns = 10 ms
Read 1 MB sequentially from disk:   30,000,000 ns = 30 ms
Send packet US → EU → US:           150,000,000 ns = 150 ms
```

### Key Takeaways

```
Memory is fast (100 ns)
Disk is slow (10 ms) - 100,000x slower than memory
Network within datacenter is acceptable (0.5 ms)
Cross-continent network is slow (150 ms)

Design implications:
- Cache in memory when possible
- Minimize disk seeks
- Colocate related services
- Use CDN for global users
```

### Storage Numbers

```
1 Byte = 8 bits
1 KB = 1,000 bytes (10^3)
1 MB = 1,000 KB = 1,000,000 bytes (10^6)
1 GB = 1,000 MB = 1,000,000,000 bytes (10^9)
1 TB = 1,000 GB = 1,000,000,000,000 bytes (10^12)
1 PB = 1,000 TB = 10^15 bytes

Common data sizes:
- Character: 1 byte
- Integer (32-bit): 4 bytes
- Long (64-bit): 8 bytes
- UUID: 16 bytes
- IPv4 address: 4 bytes
- IPv6 address: 16 bytes
- Timestamp: 8 bytes
- Short URL: 7 bytes
- Tweet: ~280 bytes
- Small image: ~200 KB
- HD photo: ~2 MB
- HD video (1 min): ~50 MB
```

### Time Conversions

```
1 second = 1,000 milliseconds (ms)
1 ms = 1,000 microseconds (µs)
1 µs = 1,000 nanoseconds (ns)

1 minute = 60 seconds
1 hour = 3,600 seconds
1 day = 86,400 seconds
1 month (30 days) = 2,592,000 seconds ≈ 2.6M seconds
1 year = 31,536,000 seconds ≈ 31.5M seconds
```

### Availability Numbers

```
99% availability = 3.65 days downtime/year
99.9% (three nines) = 8.76 hours downtime/year
99.99% (four nines) = 52.56 minutes downtime/year
99.999% (five nines) = 5.26 minutes downtime/year
99.9999% (six nines) = 31.56 seconds downtime/year
```

---

## Estimation Framework

### Step 1: Traffic Estimation

#### Daily Active Users (DAU) → Requests/Second

**Formula**:

```
Requests/second = (DAU × Actions per user per day) / 86,400
```

**Example - Twitter**:

```
Given:
- 200M DAU
- Each user: 10 reads, 1 write per day

Reads/second:
= (200M × 10) / 86,400
= 2,000M / 86,400
≈ 23,000 reads/sec

Writes/second:
= (200M × 1) / 86,400
≈ 2,300 writes/sec

Read:Write ratio = 10:1
```

#### Peak Traffic

**Rule of thumb**: Peak = 2-10x average (depends on use case)

```
Average: 23,000 reads/sec
Peak (3x): 69,000 reads/sec

Design for peak, not average!
```

#### Monthly/Yearly Projections

```
Writes/month:
= 2,300 writes/sec × 2.6M sec/month
≈ 6 billion writes/month

Writes/year:
= 6B × 12
≈ 72 billion writes/year
```

---

### Step 2: Storage Estimation

#### Calculate Data Size per Item

**Example - Tweet**:

```
tweet_id: 8 bytes (long)
user_id: 8 bytes
text: 280 bytes (max)
timestamp: 8 bytes
metadata (likes, retweets, etc.): 50 bytes
Total: ~350 bytes per tweet

Round up to 400 bytes for safety
```

#### Total Storage

**Formula**:

```
Total storage = Items × Size per item
```

**Example - Twitter (5 years)**:

```
Tweets/year: 72 billion
Over 5 years: 72B × 5 = 360 billion tweets

Storage needed:
= 360B tweets × 400 bytes
= 144,000 billion bytes
= 144 TB

With replication (3x):
= 144 TB × 3
= 432 TB
```

#### Storage Growth Rate

```
Year 1: 144 TB
Year 2: 144 TB + 144 TB = 288 TB
Year 3: 432 TB
Year 4: 576 TB
Year 5: 720 TB

Plan for growth!
```

---

### Step 3: Bandwidth Estimation

#### Incoming Bandwidth (Writes)

**Formula**:

```
Bandwidth = Requests/sec × Data size per request
```

**Example - Twitter writes**:

```
Writes: 2,300/sec
Data per write: 400 bytes

Bandwidth:
= 2,300 × 400 bytes
= 920,000 bytes/sec
= 920 KB/sec
≈ 1 MB/sec (negligible)
```

#### Outgoing Bandwidth (Reads)

**Example - Twitter reads**:

```
Reads: 23,000/sec
Data per read: 400 bytes

Bandwidth:
= 23,000 × 400 bytes
= 9,200,000 bytes/sec
= 9.2 MB/sec

Peak (3x):
= 27.6 MB/sec
```

#### Media Bandwidth

**Example - Photo uploads**:

```
Given:
- 10% of tweets have photos
- Average photo: 200 KB

Photo uploads:
= 2,300 writes/sec × 10%
= 230 photos/sec

Photo bandwidth:
= 230 × 200 KB
= 46,000 KB/sec
= 46 MB/sec

This is significant! Need CDN.
```

---

### Step 4: Memory/Cache Estimation

#### 80/20 Rule (Pareto Principle)

**Concept**: 20% of content generates 80% of traffic

**Example - Twitter**:

```
Daily reads: 23,000/sec × 86,400 sec = 2 billion reads/day

Hot tweets (20%):
= 2B × 0.2
= 400 million unique tweets accessed/day

Cache size needed:
= 400M tweets × 400 bytes
= 160 GB

Add 20% buffer:
= 160 GB × 1.2
= 192 GB

Round up to 200 GB cache
```

#### Cache Hit Ratio

**Target**: 80-90% cache hit rate

```
With 200 GB cache (20% of hot data):
- 80% requests hit cache (fast)
- 20% requests hit database (slower)

Database load:
= 23,000 reads/sec × 20%
= 4,600 reads/sec (manageable)

Without cache:
= 23,000 reads/sec to database (too much!)
```

---

### Step 5: Server Estimation

#### Application Servers

**Assumptions**:

```
- Each server handles 1,000 requests/sec
- Need headroom for failures (N+1 redundancy)
```

**Calculation**:

```
Peak reads: 69,000/sec
Servers needed: 69,000 / 1,000 = 69 servers

With N+1 redundancy:
= 69 + 1 = 70 servers

With N+2 (for maintenance):
= 69 + 2 = 71 servers
```

#### Database Servers

**Read Replicas**:

```
Database reads: 4,600/sec (after cache)
Each replica handles: 1,000 reads/sec

Replicas needed:
= 4,600 / 1,000
= 5 read replicas

With redundancy: 6 read replicas
```

**Write Primary**:

```
Writes: 2,300/sec
Single primary with failover standby
```

---

## Common Estimation Patterns

### Pattern 1: URL Shortener

**Given**:

- 100M new URLs/month
- 100:1 read:write ratio

**Calculations**:

```
1. Traffic:
   Writes: 100M / 2.6M sec ≈ 40/sec
   Reads: 40 × 100 = 4,000/sec

2. Storage (5 years):
   URLs: 100M/month × 12 × 5 = 6 billion
   Size: 6B × 500 bytes = 3 TB
   With replication: 9 TB

3. Bandwidth:
   Write: 40 × 500 bytes = 20 KB/sec
   Read: 4,000 × 500 bytes = 2 MB/sec

4. Cache:
   Daily reads: 4,000 × 86,400 = 345M
   Hot URLs (20%): 69M × 500 bytes = 34.5 GB
   Cache size: 50 GB
```

### Pattern 2: Instagram-like Service

**Given**:

- 500M users
- 100M DAU
- 2 photos/day per active user
- Average photo: 2 MB

**Calculations**:

```
1. Traffic:
   Photo uploads: (100M × 2) / 86,400 ≈ 2,300/sec
   Photo views (100:1): 230,000/sec

2. Storage (1 year):
   Photos/year: 100M × 2 × 365 = 73 billion
   Size: 73B × 2 MB = 146 PB
   With replication: 438 PB

3. Bandwidth:
   Upload: 2,300 × 2 MB = 4.6 GB/sec
   Download: 230,000 × 2 MB = 460 GB/sec

   Need CDN!

4. Cache:
   Hot photos (20%): Massive
   Use CDN instead of application cache
```

### Pattern 3: Chat Application

**Given**:

- 50M DAU
- 40 messages/day per user
- Average message: 100 bytes

**Calculations**:

```
1. Traffic:
   Messages: (50M × 40) / 86,400 ≈ 23,000/sec
   Peak (5x for chat): 115,000/sec

2. Storage (1 year):
   Messages: 50M × 40 × 365 = 730 billion
   Size: 730B × 100 bytes = 73 TB
   With replication: 219 TB

3. Bandwidth:
   Send: 23,000 × 100 bytes = 2.3 MB/sec
   Receive (1:1): 2.3 MB/sec

4. WebSocket connections:
   Concurrent users: 50M × 10% = 5M
   Connections per server: 10,000
   Servers: 5M / 10,000 = 500 servers
```

---

## Estimation Shortcuts

### Quick Multipliers

```
Per second → Per day: × 86,400 (≈ 100,000)
Per day → Per second: ÷ 86,400 (≈ 100,000)

Per second → Per month: × 2,600,000 (≈ 2.6M)
Per month → Per second: ÷ 2,600,000

1M requests/day ≈ 12 requests/sec
1K requests/sec ≈ 86M requests/day
```

### Rounding Rules

```
For estimation, round to make math easier:
- 86,400 → 100,000
- 2,592,000 → 2,500,000
- 31,536,000 → 30,000,000

Example:
100M / 86,400 ≈ 100M / 100,000 = 1,000
(Actual: 1,157, close enough!)
```

---

## Interview Tips

### Show Your Work

**Bad**:

```
"We need about 50 servers"
```

**Good**:

```
"Let me calculate:
- Peak traffic: 100,000 requests/sec
- Each server handles: 2,000 requests/sec
- Servers needed: 100,000 / 2,000 = 50
- With redundancy: 52 servers"
```

### Use Approximations

**It's okay to round**:

```
"86,400 seconds in a day, I'll round to 100,000 for easier math"
"2 MB photo, let's say 2,000,000 bytes"
```

### State Assumptions

**Always clarify**:

```
"I'm assuming:
- Each user posts 10 times per day
- Average post is 200 bytes
- Peak traffic is 3x average
Is that reasonable?"
```

### Sanity Check

**Does your answer make sense?**

```
Bad: "We need 1 million servers"
(That's more than Google!)

Bad: "We need 1 server"
(For 100M users? Unlikely!)

Good: "We need about 100 servers"
(Reasonable for this scale)
```

---

## Practice Problems

### Problem 1: Design YouTube

**Given**:

- 1 billion users
- 100M DAU
- 5 videos watched/day per user
- 1% upload videos (1 video/day)
- Average video: 50 MB

**Calculate**:

1. Video uploads per second
2. Video views per second
3. Storage needed (1 year)
4. Bandwidth (upload and download)

**Solution**:

```
1. Uploads:
   = (100M × 1%) / 86,400
   = 1M / 86,400
   ≈ 12 uploads/sec

2. Views:
   = (100M × 5) / 86,400
   = 500M / 86,400
   ≈ 5,800 views/sec

3. Storage (1 year):
   = 12 uploads/sec × 31.5M sec/year × 50 MB
   = 18.9 million videos × 50 MB
   = 945 TB/year

4. Bandwidth:
   Upload: 12 × 50 MB = 600 MB/sec
   Download: 5,800 × 50 MB = 290 GB/sec

   Need massive CDN!
```

### Problem 2: Design Twitter

**Given**:

- 200M DAU
- 100 tweets viewed/day
- 1 tweet posted/day
- Tweet: 280 bytes

**Your turn - calculate**:

1. Reads/writes per second
2. Storage (5 years)
3. Cache size

---

## Summary

**Key Formulas**:

```
Requests/sec = (DAU × Actions/day) / 86,400
Storage = Items × Size × Time period
Bandwidth = Requests/sec × Data size
Cache = Hot data (20%) × Size
Servers = Requests/sec / Capacity per server
```

**Remember**:

- Show your work
- Round for easier math
- State assumptions
- Sanity check results
- These numbers drive your design!

**AWS Reference**:

- **EC2**: ~1,000-10,000 req/sec per instance
- **RDS**: ~1,000-5,000 queries/sec
- **DynamoDB**: Unlimited (with auto-scaling)
- **S3**: 5,500 GET/sec per prefix
- **CloudFront**: Unlimited (CDN)
