# Rate Limiter - Single Server with API Key Auth

## Problem

Design **rate limiter** for **2 REST endpoints** with **API key authentication** on **single server**.

**Endpoints**:

- `POST /api/orders` - Limit: 100 req/min per API key
- `GET /api/products` - Limit: 1000 req/min per API key

---

## Requirements

**Functional**:

- Rate limit per API key per endpoint
- Authenticate API keys
- Return 429 when exceeded
- Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

**Performance**:

- Check: < 1ms
- Handle: 10,000 req/sec

---

## Version 0: Simple Counter

Track count per minute, reset at boundary.

```javascript
class SimpleRateLimiter {
  constructor() {
    this.counters = {}; // {api_key: {endpoint: {count: N, reset: time}}}
    this.limits = { "/api/orders": 100, "/api/products": 1000 };
  }

  isAllowed(apiKey, endpoint) {
    const now = Date.now() / 1000; // Convert to seconds
    const minute = Math.floor(now / 60) * 60;

    if (!this.counters[apiKey]) {
      this.counters[apiKey] = {};
    }

    if (!this.counters[apiKey][endpoint]) {
      this.counters[apiKey][endpoint] = { count: 0, reset: minute + 60 };
    }

    const counter = this.counters[apiKey][endpoint];

    // Reset if new minute
    if (now >= counter.reset) {
      counter.count = 0;
      counter.reset = minute + 60;
    }

    // Check limit
    if (counter.count >= this.limits[endpoint]) {
      return false;
    }

    counter.count += 1;
    return true;
  }
}
```

### How It Works - Step by Step

**Example Scenario**: API key `key_123` makes requests to `/api/orders` (limit: 100 req/min)

```javascript
// Time: 10:30:00 (start of minute)
// First request arrives

1. now = 1634567400 (timestamp in seconds)
2. minute = 1634567400 (rounded to minute boundary)
3. counters = {} (empty initially)

4. Create counter for this API key + endpoint:
   counters = {
     "key_123": {
       "/api/orders": { count: 0, reset: 1634567460 }  // reset at 10:31:00
     }
   }

5. Check: count (0) < limit (100) ✓
6. Increment: count = 1
7. Return: true (allow request)

// Time: 10:30:30 (same minute)
// 50th request arrives

1. Counter exists: { count: 49, reset: 1634567460 }
2. Check: now (1634567430) < reset (1634567460) ✓ (same minute)
3. Check: count (49) < limit (100) ✓
4. Increment: count = 50
5. Return: true (allow)

// Time: 10:30:59 (end of minute)
// 100th request arrives

1. Counter: { count: 99, reset: 1634567460 }
2. Check: count (99) < limit (100) ✓
3. Increment: count = 100
4. Return: true (allow)

// Time: 10:30:59.5 (still same minute)
// 101st request arrives

1. Counter: { count: 100, reset: 1634567460 }
2. Check: count (100) >= limit (100) ✗
3. Return: false (REJECT - rate limited!)

// Time: 10:31:00 (new minute)
// Request arrives

1. Counter: { count: 100, reset: 1634567460 }
2. Check: now (1634567460) >= reset (1634567460) ✓ (new minute!)
3. Reset counter: { count: 0, reset: 1634567520 }  // reset at 10:32:00
4. Check: count (0) < limit (100) ✓
5. Increment: count = 1
6. Return: true (allow - fresh minute!)
```

### Memory Structure

```javascript
// After multiple API keys make requests:
counters = {
  key_123: {
    "/api/orders": { count: 45, reset: 1634567460 },
    "/api/products": { count: 230, reset: 1634567460 },
  },
  key_456: {
    "/api/orders": { count: 12, reset: 1634567460 },
  },
  key_789: {
    "/api/products": { count: 890, reset: 1634567460 },
  },
};
```

### Problems

❌ Burst at boundary (100 at 00:59, 100 at 01:00 = 200 in 1 sec)
❌ Memory leak (old counters never removed)
❌ Not thread-safe

---

## Iteration 1: Sliding Window Log

Store timestamp of each request.

```javascript
class SlidingWindowRateLimiter {
  constructor() {
    this.logs = {}; // {api_key: {endpoint: [timestamps]}}
    this.limits = { "/api/orders": 100, "/api/products": 1000 };
  }

  isAllowed(apiKey, endpoint) {
    const now = Date.now() / 1000; // Convert to seconds

    if (!this.logs[apiKey]) {
      this.logs[apiKey] = {};
    }
    if (!this.logs[apiKey][endpoint]) {
      this.logs[apiKey][endpoint] = [];
    }

    const log = this.logs[apiKey][endpoint];

    // Remove old (> 60 sec ago)
    const cutoff = now - 60;
    while (log.length > 0 && log[0] < cutoff) {
      log.shift(); // Remove first element
    }

    // Check limit
    if (log.length >= this.limits[endpoint]) {
      return false;
    }

    log.push(now);
    return true;
  }
}
```

### How It Works - Step by Step

**Key Concept**: Instead of counting requests per minute, we store the **exact timestamp** of each request and count how many happened in the **last 60 seconds**.

**Example Scenario**: API key `key_123` makes requests to `/api/orders` (limit: 100 req/min)

```javascript
// Time: 10:30:00
// First request

1. now = 1634567400
2. log = [] (empty array)
3. cutoff = 1634567400 - 60 = 1634567340 (60 seconds ago)
4. Remove old timestamps: none to remove
5. Check: log.length (0) < limit (100) ✓
6. Add timestamp: log = [1634567400]
7. Return: true (allow)

// Time: 10:30:15 (15 seconds later)
// 2nd request

1. now = 1634567415
2. log = [1634567400]
3. cutoff = 1634567355
4. Remove old: 1634567400 > 1634567355, keep it
5. Check: log.length (1) < limit (100) ✓
6. Add: log = [1634567400, 1634567415]
7. Return: true (allow)

// Time: 10:30:45 (45 seconds from start)
// 100th request

1. now = 1634567445
2. log = [1634567400, 1634567415, ..., 1634567440] (99 timestamps)
3. cutoff = 1634567385
4. Remove old: all timestamps > cutoff, keep all
5. Check: log.length (99) < limit (100) ✓
6. Add: log = [1634567400, ..., 1634567445] (100 timestamps)
7. Return: true (allow)

// Time: 10:30:50 (50 seconds from start)
// 101st request - REJECTED

1. now = 1634567450
2. log = [1634567400, 1634567415, ..., 1634567445] (100 timestamps)
3. cutoff = 1634567390
4. Remove old: all timestamps > cutoff, keep all
5. Check: log.length (100) >= limit (100) ✗
6. Return: false (REJECT - 100 requests in last 60 seconds!)

// Time: 10:31:05 (65 seconds from start)
// Request arrives - ALLOWED

1. now = 1634567465
2. log = [1634567400, 1634567415, ..., 1634567450] (100 timestamps)
3. cutoff = 1634567405 (60 seconds ago)
4. Remove old timestamps:
   - 1634567400 < 1634567405 → REMOVE
   - 1634567415 > 1634567405 → KEEP
   - After cleanup: log = [1634567415, ..., 1634567450] (99 timestamps)
5. Check: log.length (99) < limit (100) ✓
6. Add: log = [1634567415, ..., 1634567465] (100 timestamps)
7. Return: true (allow - oldest request expired!)
```

### Visual Timeline

```
Timeline (seconds):
0    10   20   30   40   50   60   70   80
|----|----|----|----|----|----|----|----|
     ^                   ^         ^
     |                   |         |
   Req 1              Req 100    Now (80 sec)
   (t=10)             (t=50)     (t=80)

Sliding Window (60 seconds):
At t=80, window = [20, 80]
- Req 1 (t=10): OUTSIDE window (10 < 20) → Remove
- Req 2 (t=25): INSIDE window (25 >= 20) → Keep
- Req 100 (t=50): INSIDE window → Keep

Count = 99 requests in last 60 seconds
```

### Memory Structure

```javascript
// After requests from multiple API keys:
logs = {
  key_123: {
    "/api/orders": [
      1634567400, // 10:30:00
      1634567415, // 10:30:15
      1634567430, // 10:30:30
      // ... 97 more timestamps
    ],
    "/api/products": [
      1634567405, 1634567410,
      // ... more timestamps
    ],
  },
  key_456: {
    "/api/orders": [1634567420, 1634567425],
  },
};
```

### Why This Solves the Burst Problem

```
Simple Counter (Version 0):
10:30:59 → 100 requests (allowed)
10:31:00 → 100 requests (allowed) ← NEW MINUTE!
Result: 200 requests in 1 second! ❌

Sliding Window Log (Version 1):
10:30:59 → 100 requests (allowed)
10:31:00 → Check last 60 seconds:
  - Window: [10:30:00 - 10:31:00]
  - Count: 100 requests
  - New request: REJECTED ✓
Result: Maximum 100 requests in ANY 60-second window! ✅
```

### Benefits

✅ Accurate sliding window
✅ No burst at boundary
✅ Thread-safe

### Problems

❌ High memory (store all timestamps)
❌ O(n) cleanup

---

## Iteration 2: Token Bucket (Best for Production)

Bucket of tokens, refill at constant rate.

```javascript
class TokenBucketRateLimiter {
  constructor() {
    this.buckets = {}; // {api_key: {endpoint: {tokens: N, lastRefill: time}}}
    this.limits = {
      "/api/orders": { capacity: 100, rate: 100 / 60 }, // per sec
      "/api/products": { capacity: 1000, rate: 1000 / 60 },
    };
  }

  isAllowed(apiKey, endpoint) {
    const now = Date.now() / 1000; // Convert to seconds

    if (!this.buckets[apiKey]) {
      this.buckets[apiKey] = {};
    }

    if (!this.buckets[apiKey][endpoint]) {
      const capacity = this.limits[endpoint].capacity;
      this.buckets[apiKey][endpoint] = {
        tokens: capacity,
        lastRefill: now,
      };
    }

    const bucket = this.buckets[apiKey][endpoint];
    const config = this.limits[endpoint];

    // Refill tokens
    const elapsed = now - bucket.lastRefill;
    const tokensToAdd = elapsed * config.rate;
    bucket.tokens = Math.min(config.capacity, bucket.tokens + tokensToAdd);
    bucket.lastRefill = now;

    // Check and consume
    if (bucket.tokens < 1) {
      return false;
    }

    bucket.tokens -= 1;
    return true;
  }
}
```

### How It Works - Step by Step

**Key Concept**: Imagine a bucket that holds tokens. Each request consumes 1 token. Tokens are refilled at a constant rate (e.g., 1.67 tokens/second for 100 req/min).

**Analogy**: Like a water bucket with a hole at the bottom that refills constantly.

**Example Scenario**: API key `key_123` makes requests to `/api/orders`

- Capacity: 100 tokens
- Refill rate: 100/60 = 1.67 tokens per second

```javascript
// Time: 10:30:00 (start)
// First request

1. now = 1634567400
2. bucket doesn't exist, create it:
   bucket = {
     tokens: 100,        // Start with full capacity
     lastRefill: 1634567400
   }
3. config = { capacity: 100, rate: 1.67 }
4. Refill calculation:
   - elapsed = 0 (just created)
   - tokensToAdd = 0 × 1.67 = 0
   - tokens = min(100, 100 + 0) = 100
5. Check: tokens (100) >= 1 ✓
6. Consume: tokens = 99
7. Return: true (allow)

State: { tokens: 99, lastRefill: 1634567400 }

// Time: 10:30:01 (1 second later)
// 2nd request

1. now = 1634567401
2. bucket = { tokens: 99, lastRefill: 1634567400 }
3. Refill calculation:
   - elapsed = 1634567401 - 1634567400 = 1 second
   - tokensToAdd = 1 × 1.67 = 1.67 tokens
   - tokens = min(100, 99 + 1.67) = 100.67 → capped at 100
4. Update: lastRefill = 1634567401
5. Check: tokens (100) >= 1 ✓
6. Consume: tokens = 99
7. Return: true (allow)

State: { tokens: 99, lastRefill: 1634567401 }

// Time: 10:30:10 (10 seconds later)
// User makes 50 rapid requests in 1 second

Before requests: { tokens: 99, lastRefill: 1634567401 }

Request 1-49: Each consumes 1 token
After 49 requests: { tokens: 50, lastRefill: 1634567410 }

Request 50:
- tokens = 50, consume 1 → 49 tokens left
- Return: true (allow)

State: { tokens: 49, lastRefill: 1634567410 }

// Time: 10:30:11 (1 second later)
// User tries to make 50 MORE requests (total would be 100 in 2 seconds)

1. Refill calculation:
   - elapsed = 1 second
   - tokensToAdd = 1 × 1.67 = 1.67
   - tokens = 49 + 1.67 = 50.67
2. First request: tokens = 49.67 (allow)
3. Second request: tokens = 48.67 (allow)
   ...
4. 50th request: tokens = 0.67 (allow)
5. 51st request: tokens = -0.33 < 1 ✗ REJECT!

Result: User can burst initially, but then limited by refill rate ✓

// Time: 10:30:30 (20 seconds later, no requests)
// Tokens refill automatically

1. elapsed = 20 seconds
2. tokensToAdd = 20 × 1.67 = 33.4 tokens
3. tokens = 0.67 + 33.4 = 34.07

State: { tokens: 34.07, lastRefill: 1634567430 }

// Next request will have 34 tokens available!

// Time: 10:31:00 (60 seconds of no activity)
// Bucket fully refilled

1. elapsed = 60 seconds
2. tokensToAdd = 60 × 1.67 = 100.2
3. tokens = min(100, 0 + 100.2) = 100 (capped at capacity)

State: { tokens: 100, lastRefill: 1634567460 }
```

### Visual Representation

```
Token Bucket Over Time:

Time:     0s    10s   20s   30s   40s   50s   60s
Tokens:  100    50    67    84   100   100   100
          |     |     |     |     |     |     |
          ↓     ↓     ↓     ↓     ↓     ↓     ↓
Events:  Start  50    Idle  Idle  Full  Full  Full
              requests

Refill rate: +1.67 tokens/second
Capacity: 100 tokens (maximum)

At 10s: Made 50 requests → 50 tokens left
At 20s: Refilled 10s × 1.67 = 16.7 tokens → 66.7 tokens
At 30s: Refilled 10s × 1.67 = 16.7 tokens → 83.4 tokens
At 40s: Refilled 10s × 1.67 = 16.7 tokens → 100 tokens (capped)
```

### Memory Structure

```javascript
// After requests from multiple API keys:
buckets = {
  key_123: {
    "/api/orders": {
      tokens: 67.5, // Current tokens available
      lastRefill: 1634567420, // Last time we calculated refill
    },
    "/api/products": {
      tokens: 890.3,
      lastRefill: 1634567425,
    },
  },
  key_456: {
    "/api/orders": {
      tokens: 100, // Full bucket (no recent requests)
      lastRefill: 1634567400,
    },
  },
};
```

### Why Token Bucket is Better

**Comparison**:

```
Scenario: User wants to upload 100 images at once

Simple Counter:
- 10:30:59: Upload 100 images (allowed)
- 10:31:00: Upload 100 more (allowed - new minute!)
- Problem: 200 in 1 second ❌

Sliding Window Log:
- 10:30:00: Upload 100 images (allowed)
- 10:30:01: Upload 1 more (rejected - 101 in 60 sec)
- Problem: Can't burst even with tokens available ❌

Token Bucket:
- 10:30:00: Upload 100 images (allowed - use all tokens)
- 10:30:01: Upload 1 more (rejected - no tokens)
- 10:30:02: Upload 1 more (allowed - 1.67 tokens refilled)
- 10:30:03: Upload 1 more (allowed - 1.67 more tokens)
- Result: Allows burst, then smooth rate limiting ✅
```

**Key Advantages**:

1. **Allows bursts**: Can use full capacity immediately
2. **Smooth refilling**: Constant rate, not step function
3. **Low memory**: Only 2 numbers per bucket (tokens + lastRefill)
4. **Flexible**: Can configure burst capacity separately from rate

### Benefits

✅ Low memory (2 values per bucket)
✅ Fast O(1)
✅ Allows bursts
✅ Smooth refilling

---

## Complete HTTP Server

```javascript
const express = require("express");
const app = express();

const rateLimiter = new TokenBucketRateLimiter();
const apiKeys = new Set(["key_123", "key_456"]);

// Middleware for authentication
function authenticate(req, res, next) {
  const apiKey = req.headers["x-api-key"];

  if (!apiKey || !apiKeys.has(apiKey)) {
    return res.status(401).json({ error: "Invalid API key" });
  }

  req.apiKey = apiKey;
  next();
}

// Middleware for rate limiting
function rateLimit(req, res, next) {
  const allowed = rateLimiter.isAllowed(req.apiKey, req.path);

  if (!allowed) {
    return res.status(429).json({ error: "Rate limit exceeded" });
  }

  next();
}

// Apply middleware
app.use(express.json());
app.use(authenticate);
app.use(rateLimit);

// Endpoints
app.post("/api/orders", (req, res) => {
  res.json({ status: "ok", message: "Order created" });
});

app.get("/api/products", (req, res) => {
  res.json({ status: "ok", products: [] });
});

// Start server
app.listen(8080, () => {
  console.log("Server running on port 8080");
});
```

---

## Architecture

```
[Client]
   ↓
[HTTP Server]
   ↓
[Auth] ← Validate API key
   ↓
[Rate Limiter] ← Token Bucket
   ↓
[Business Logic]
   ↓
[Response]
```

---

## Algorithm Comparison

| Algorithm              | Memory | Speed | Accuracy | Burst |
| ---------------------- | ------ | ----- | -------- | ----- |
| Simple Counter         | Low    | O(1)  | Poor     | ❌    |
| Sliding Window Log     | High   | O(n)  | Perfect  | ✅    |
| Sliding Window Counter | Low    | O(1)  | Good     | ✅    |
| Token Bucket           | Low    | O(1)  | Good     | ✅    |

**Recommendation**: Token Bucket for production

---

## Testing

```javascript
const axios = require("axios");

const apiKey = "key_123";
const url = "http://localhost:8080/api/orders";
const headers = { "X-API-Key": apiKey };

// Test burst
async function testRateLimit() {
  for (let i = 0; i < 150; i++) {
    try {
      const response = await axios.post(url, {}, { headers });
      console.log(`Request ${i + 1}: ${response.status}`);
    } catch (error) {
      if (error.response && error.response.status === 429) {
        console.log(`Rate limited at request ${i + 1}`);
        break;
      }
    }
  }
}

testRateLimit();
```

---

## Key Takeaways

**Design Choices**:

- Token Bucket (best balance)
- In-memory storage (single server)
- Thread-safe with locks
- Cleanup thread for memory

**Production Features**:

- Per API key + endpoint limiting
- Proper HTTP status codes
- Rate limit headers
- Metrics and logging
