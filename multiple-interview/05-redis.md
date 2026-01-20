# Redis Caching Strategies

## Overview

Redis is an in-memory data store used as a database, cache, message broker, and streaming engine. Perfect for high-performance caching in financial systems where sub-millisecond latency is critical.

---

## Core Data Structures

### 1. Strings

```typescript
import { createClient } from 'redis';

const client = createClient({ url: 'redis://localhost:6379' });
await client.connect();

// Set/Get basic values
await client.set('user:1001:balance', '1500.50');
const balance = await client.get('user:1001:balance');

// Set with expiration (EX = seconds, PX = milliseconds)
await client.setEx('session:abc123', 3600, JSON.stringify({ userId: '1001', role: 'user' }));

// Set only if not exists
await client.setNX('lock:transaction:tx123', 'processing');

// Increment/Decrement (atomic operations)
await client.incr('user:1001:login_count');
await client.incrBy('user:1001:points', 100);
await client.decrBy('user:1001:balance', 50);

// Get and set atomically
const oldValue = await client.getSet('user:1001:status', 'active');

// Multiple keys
await client.mSet({
  'user:1001:email': 'user1@example.com',
  'user:1001:name': 'John Doe',
  'user:1001:verified': 'true'
});

const values = await client.mGet(['user:1001:email', 'user:1001:name']);
```

### 2. Hashes - Perfect for Objects

```typescript
// Hash operations - ideal for user profiles
await client.hSet('user:1001', {
  email: 'user1@example.com',
  balance: '1500.50',
  level: '5',
  vip: 'true'
});

// Get single field
const email = await client.hGet('user:1001', 'email');

// Get all fields
const user = await client.hGetAll('user:1001');
// { email: 'user1@example.com', balance: '1500.50', level: '5', vip: 'true' }

// Check if field exists
const exists = await client.hExists('user:1001', 'email');

// Increment field
await client.hIncrBy('user:1001', 'balance', 100);
await client.hIncrByFloat('user:1001', 'balance', 50.25);

// Get multiple fields
const fields = await client.hmGet('user:1001', ['email', 'balance']);

// Delete fields
await client.hDel('user:1001', 'vip');

// Real-world example: Cache database query results
interface Package {
  name: string;
  version: string;
  architecture: string;
  size: number;
}

async function cachePackage(id: number, pkg: Package): Promise<void> {
  await client.hSet(`package:${id}`, {
    name: pkg.name,
    version: pkg.version,
    architecture: pkg.architecture,
    size: pkg.size.toString()
  });
  
  // Set expiration on the entire hash
  await client.expire(`package:${id}`, 3600); // 1 hour
}

async function getPackageFromCache(id: number): Promise<Package | null> {
  const pkg = await client.hGetAll(`package:${id}`);
  
  if (Object.keys(pkg).length === 0) {
    return null;
  }
  
  return {
    name: pkg.name,
    version: pkg.version,
    architecture: pkg.architecture,
    size: parseInt(pkg.size)
  };
}
```

### 3. Lists - Queues and Recent Activity

```typescript
// Lists - FIFO/LIFO operations

// Push to list (LPUSH = left/head, RPUSH = right/tail)
await client.lPush('user:1001:notifications', JSON.stringify({
  id: 'notif1',
  message: 'Deposit successful',
  timestamp: Date.now()
}));

// Get list length
const count = await client.lLen('user:1001:notifications');

// Get range (0 = first, -1 = last)
const notifications = await client.lRange('user:1001:notifications', 0, 9); // First 10

// Pop from list
const latest = await client.lPop('user:1001:notifications');
const oldest = await client.rPop('user:1001:notifications');

// Blocking pop (waits until item available)
const item = await client.blPop('queue:transactions', 10); // Wait 10 seconds

// Trim list to keep only N items
await client.lTrim('user:1001:recent_games', 0, 99); // Keep last 100

// Real-world: Recent transaction history
async function addTransaction(userId: string, transaction: any): Promise<void> {
  await client.lPush(
    `user:${userId}:recent_transactions`,
    JSON.stringify(transaction)
  );
  
  // Keep only last 50 transactions
  await client.lTrim(`user:${userId}:recent_transactions`, 0, 49);
}

async function getRecentTransactions(userId: string, limit: number = 10): Promise<any[]> {
  const transactions = await client.lRange(
    `user:${userId}:recent_transactions`,
    0,
    limit - 1
  );
  
  return transactions.map(tx => JSON.parse(tx));
}

// Task queue implementation
class RedisQueue {
  constructor(private client: any, private queueName: string) {}

  async enqueue(task: any): Promise<void> {
    await this.client.rPush(this.queueName, JSON.stringify(task));
  }

  async dequeue(timeout: number = 0): Promise<any | null> {
    const result = await this.client.blPop(this.queueName, timeout);
    return result ? JSON.parse(result.element) : null;
  }

  async size(): Promise<number> {
    return await this.client.lLen(this.queueName);
  }
}
```

### 4. Sets - Unique Items

```typescript
// Sets - unordered unique items

// Add members
await client.sAdd('user:1001:favorite_games', ['slot1', 'poker', 'blackjack']);

// Check membership
const isFavorite = await client.sIsMember('user:1001:favorite_games', 'poker');

// Get all members
const games = await client.sMembers('user:1001:favorite_games');

// Remove member
await client.sRem('user:1001:favorite_games', 'slot1');

// Random member
const randomGame = await client.sRandMember('user:1001:favorite_games');

// Pop random member (removes it)
const game = await client.sPop('user:1001:favorite_games');

// Set operations
await client.sAdd('user:1001:games', ['poker', 'slots', 'roulette']);
await client.sAdd('user:1002:games', ['poker', 'blackjack', 'slots']);

// Intersection (common games)
const common = await client.sInter(['user:1001:games', 'user:1002:games']);
// ['poker', 'slots']

// Union (all unique games)
const all = await client.sUnion(['user:1001:games', 'user:1002:games']);

// Difference (games in set1 but not set2)
const unique = await client.sDiff(['user:1001:games', 'user:1002:games']);
// ['roulette']

// Real-world: Online users tracking
async function userOnline(userId: string): Promise<void> {
  await client.sAdd('online:users', userId);
  await client.set(`user:${userId}:last_seen`, Date.now());
}

async function userOffline(userId: string): Promise<void> {
  await client.sRem('online:users', userId);
}

async function getOnlineUsers(): Promise<string[]> {
  return await client.sMembers('online:users');
}

async function getOnlineCount(): Promise<number> {
  return await client.sCard('online:users');
}

// Active sessions per game
async function joinGame(userId: string, gameId: string): Promise<void> {
  await client.sAdd(`game:${gameId}:players`, userId);
}

async function leaveGame(userId: string, gameId: string): Promise<void> {
  await client.sRem(`game:${gameId}:players`, userId);
}

async function getGamePlayers(gameId: string): Promise<string[]> {
  return await client.sMembers(`game:${gameId}:players`);
}
```

### 5. Sorted Sets - Leaderboards

```typescript
// Sorted Sets - ordered by score

// Add members with scores
await client.zAdd('leaderboard:daily', [
  { score: 15000, value: 'user1001' },
  { score: 12500, value: 'user1002' },
  { score: 18000, value: 'user1003' },
  { score: 9000, value: 'user1004' }
]);

// Increment score
await client.zIncrBy('leaderboard:daily', 500, 'user1001');

// Get rank (0-based, ascending order)
const rank = await client.zRank('leaderboard:daily', 'user1001');

// Get reverse rank (descending order)
const topRank = await client.zRevRank('leaderboard:daily', 'user1001');

// Get score
const score = await client.zScore('leaderboard:daily', 'user1001');

// Get top N players (descending)
const topPlayers = await client.zRangeWithScores('leaderboard:daily', 0, 9, {
  REV: true // Reverse order (highest first)
});
// [{ value: 'user1003', score: 18000 }, { value: 'user1001', score: 15500 }, ...]

// Get range by score
const highScorers = await client.zRangeByScore('leaderboard:daily', 10000, 20000);

// Count members in score range
const count = await client.zCount('leaderboard:daily', 10000, 20000);

// Remove by rank
await client.zRemRangeByRank('leaderboard:daily', 0, -101); // Keep top 100

// Remove by score
await client.zRemRangeByScore('leaderboard:daily', '-inf', 5000);

// Real-world: Comprehensive leaderboard system
class Leaderboard {
  constructor(private client: any, private key: string) {}

  async addScore(userId: string, score: number): Promise<void> {
    await this.client.zAdd(this.key, [{ score, value: userId }]);
  }

  async incrementScore(userId: string, points: number): Promise<number> {
    return await this.client.zIncrBy(this.key, points, userId);
  }

  async getTopPlayers(limit: number = 10): Promise<Array<{ userId: string; score: number; rank: number }>> {
    const players = await this.client.zRangeWithScores(this.key, 0, limit - 1, { REV: true });
    
    return players.map((player, index) => ({
      userId: player.value,
      score: player.score,
      rank: index + 1
    }));
  }

  async getUserRank(userId: string): Promise<{ rank: number; score: number } | null> {
    const [rank, score] = await Promise.all([
      this.client.zRevRank(this.key, userId),
      this.client.zScore(this.key, userId)
    ]);

    if (score === null) return null;

    return {
      rank: rank + 1, // Convert to 1-based
      score
    };
  }

  async getUsersAroundUser(userId: string, range: number = 5): Promise<any[]> {
    const rank = await this.client.zRevRank(this.key, userId);
    if (rank === null) return [];

    const start = Math.max(0, rank - range);
    const end = rank + range;

    const players = await this.client.zRangeWithScores(this.key, start, end, { REV: true });
    
    return players.map((player, index) => ({
      userId: player.value,
      score: player.score,
      rank: start + index + 1
    }));
  }

  async getTotalPlayers(): Promise<number> {
    return await this.client.zCard(this.key);
  }

  async removePlayer(userId: string): Promise<void> {
    await this.client.zRem(this.key, userId);
  }

  async reset(): Promise<void> {
    await this.client.del(this.key);
  }
}

// Usage
const dailyLeaderboard = new Leaderboard(client, 'leaderboard:daily');
await dailyLeaderboard.addScore('user1001', 15000);
await dailyLeaderboard.incrementScore('user1001', 500);
const topPlayers = await dailyLeaderboard.getTopPlayers(10);
const userRank = await dailyLeaderboard.getUserRank('user1001');
```

---

## Caching Strategies

### 1. Cache-Aside (Lazy Loading)

```typescript
class CacheAsideRepository {
  constructor(
    private redis: any,
    private db: any,
    private ttl: number = 3600
  ) {}

  async getUser(userId: string): Promise<any> {
    const cacheKey = `user:${userId}`;
    
    // Try cache first
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      console.log('Cache hit');
      return JSON.parse(cached);
    }

    console.log('Cache miss - querying database');
    
    // Query database
    const user = await this.db.query('SELECT * FROM users WHERE id = $1', [userId]);
    
    if (user) {
      // Store in cache
      await this.redis.setEx(cacheKey, this.ttl, JSON.stringify(user));
    }

    return user;
  }

  async updateUser(userId: string, data: any): Promise<void> {
    // Update database
    await this.db.query('UPDATE users SET ... WHERE id = $1', [userId]);
    
    // Invalidate cache
    await this.redis.del(`user:${userId}`);
  }
}
```

### 2. Write-Through Cache

```typescript
class WriteThroughCache {
  constructor(private redis: any, private db: any) {}

  async setUser(userId: string, user: any): Promise<void> {
    // Write to database first
    await this.db.query('INSERT INTO users ... VALUES ...', [user]);
    
    // Then write to cache
    await this.redis.setEx(`user:${userId}`, 3600, JSON.stringify(user));
  }
}
```

### 3. Write-Behind Cache (Write-Back)

```typescript
class WriteBehindCache {
  private writeQueue: Map<string, any> = new Map();
  private flushInterval: NodeJS.Timeout;

  constructor(private redis: any, private db: any) {
    // Flush queue every 5 seconds
    this.flushInterval = setInterval(() => this.flush(), 5000);
  }

  async setUser(userId: string, user: any): Promise<void> {
    // Write to cache immediately
    await this.redis.setEx(`user:${userId}`, 3600, JSON.stringify(user));
    
    // Queue database write
    this.writeQueue.set(userId, user);
  }

  private async flush(): Promise<void> {
    if (this.writeQueue.size === 0) return;

    console.log(`Flushing ${this.writeQueue.size} writes to database`);

    const writes = Array.from(this.writeQueue.entries());
    this.writeQueue.clear();

    // Batch write to database
    await Promise.all(
      writes.map(([userId, user]) =>
        this.db.query('INSERT INTO users ... ON CONFLICT ... UPDATE ...', [user])
      )
    );
  }

  destroy(): void {
    clearInterval(this.flushInterval);
    this.flush();
  }
}
```

### 4. Cache Patterns for iGaming

```typescript
// User session caching
interface UserSession {
  userId: string;
  sessionId: string;
  ipAddress: string;
  userAgent: string;
  loginAt: number;
}

async function createSession(session: UserSession): Promise<void> {
  const sessionKey = `session:${session.sessionId}`;
  
  await client.setEx(
    sessionKey,
    86400, // 24 hours
    JSON.stringify(session)
  );
  
  // Track user's active sessions
  await client.sAdd(`user:${session.userId}:sessions`, session.sessionId);
}

async function getSession(sessionId: string): Promise<UserSession | null> {
  const data = await client.get(`session:${sessionId}`);
  return data ? JSON.parse(data) : null;
}

async function revokeSession(sessionId: string): Promise<void> {
  const session = await getSession(sessionId);
  if (session) {
    await client.del(`session:${sessionId}`);
    await client.sRem(`user:${session.userId}:sessions`, sessionId);
  }
}

// Package metadata caching (using pagila schema concept)
async function cachePackageMetadata(id: number): Promise<void> {
  // Fetch from database
  const pkg = await db.query(
    'SELECT id, aptdata FROM packages_apt_postgresql_org WHERE id = $1',
    [id]
  );

  if (pkg) {
    // Cache full package data
    await client.hSet(`package:${id}`, {
      id: pkg.id.toString(),
      name: pkg.aptdata.name,
      version: pkg.aptdata.version,
      architecture: pkg.aptdata.architecture,
      size: pkg.aptdata.metadata.size.toString(),
      maintainer: pkg.aptdata.metadata.maintainer
    });

    // Add to architecture index
    await client.sAdd(`packages:arch:${pkg.aptdata.architecture}`, id.toString());

    // Add to sorted set by size
    await client.zAdd('packages:by_size', [
      { score: pkg.aptdata.metadata.size, value: id.toString() }
    ]);

    // Set expiration
    await client.expire(`package:${id}`, 3600);
  }
}

async function getPackagesByArchitecture(architecture: string): Promise<number[]> {
  const ids = await client.sMembers(`packages:arch:${architecture}`);
  return ids.map(id => parseInt(id));
}

async function getLargestPackages(limit: number = 10): Promise<any[]> {
  const pkgIds = await client.zRangeWithScores('packages:by_size', 0, limit - 1, {
    REV: true
  });

  return Promise.all(
    pkgIds.map(async (item) => {
      const pkg = await client.hGetAll(`package:${item.value}`);
      return { ...pkg, size: item.score };
    })
  );
}

// Rate limiting with Redis
class RateLimiter {
  constructor(private client: any) {}

  async checkLimit(
    key: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<{ allowed: boolean; remaining: number }> {
    const now = Date.now();
    const windowStart = now - (windowSeconds * 1000);

    // Remove old entries
    await this.client.zRemRangeByScore(key, '-inf', windowStart);

    // Count requests in window
    const count = await this.client.zCard(key);

    if (count < maxRequests) {
      // Add new request
      await this.client.zAdd(key, [{ score: now, value: `${now}` }]);
      await this.client.expire(key, windowSeconds);
      
      return {
        allowed: true,
        remaining: maxRequests - count - 1
      };
    }

    return {
      allowed: false,
      remaining: 0
    };
  }
}

// Usage
const limiter = new RateLimiter(client);
const result = await limiter.checkLimit('ratelimit:user:1001', 100, 60);

if (result.allowed) {
  // Process request
  console.log(`Requests remaining: ${result.remaining}`);
} else {
  // Reject request
  console.log('Rate limit exceeded');
}

// Distributed locking
class RedisLock {
  constructor(private client: any, private key: string, private ttl: number = 10) {}

  async acquire(): Promise<boolean> {
    const lockKey = `lock:${this.key}`;
    const lockValue = `${Date.now()}-${Math.random()}`;
    
    const acquired = await this.client.set(lockKey, lockValue, {
      NX: true, // Only set if not exists
      EX: this.ttl // Expiration in seconds
    });

    return acquired !== null;
  }

  async release(): Promise<void> {
    await this.client.del(`lock:${this.key}`);
  }

  async extend(): Promise<void> {
    await this.client.expire(`lock:${this.key}`, this.ttl);
  }
}

// Usage: Ensure only one process handles a transaction
async function processTransaction(transactionId: string): Promise<void> {
  const lock = new RedisLock(client, `transaction:${transactionId}`, 30);
  
  const acquired = await lock.acquire();
  if (!acquired) {
    throw new Error('Transaction is being processed by another worker');
  }

  try {
    // Process transaction
    console.log('Processing transaction...');
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Extend lock if needed
    await lock.extend();
    
    console.log('Transaction completed');
  } finally {
    await lock.release();
  }
}
```

---

## Pub/Sub

```typescript
// Publisher
const publisher = createClient({ url: 'redis://localhost:6379' });
await publisher.connect();

await publisher.publish('transactions', JSON.stringify({
  id: 'tx123',
  userId: 'user1001',
  amount: 100,
  type: 'deposit'
}));

// Subscriber
const subscriber = createClient({ url: 'redis://localhost:6379' });
await subscriber.connect();

await subscriber.subscribe('transactions', (message) => {
  const transaction = JSON.parse(message);
  console.log('Received transaction:', transaction);
});

// Pattern subscription
await subscriber.pSubscribe('user:*:notifications', (message, channel) => {
  console.log(`Message on ${channel}:`, message);
});

// Real-world: Real-time notifications
class NotificationService {
  private publisher: any;
  private subscriber: any;

  async initialize() {
    this.publisher = createClient();
    this.subscriber = createClient();
    await Promise.all([this.publisher.connect(), this.subscriber.connect()]);
  }

  async notifyUser(userId: string, notification: any): Promise<void> {
    await this.publisher.publish(
      `user:${userId}:notifications`,
      JSON.stringify(notification)
    );
  }

  async subscribeToUser(userId: string, callback: (notification: any) => void): Promise<void> {
    await this.subscriber.subscribe(`user:${userId}:notifications`, (message) => {
      callback(JSON.parse(message));
    });
  }
}
```

---

## Interview Questions

### Conceptual

1. **Q: What's the difference between Redis and Memcached?**
   - A: Redis supports multiple data structures (strings, lists, sets, sorted sets, hashes), persistence, pub/sub, and transactions. Memcached is simpler, only supports key-value strings, no persistence, but slightly faster for simple caching. Redis is better for complex applications.

2. **Q: Explain Redis persistence options.**
   - A: **RDB** (snapshots) - point-in-time snapshots, compact, faster restart but potential data loss. **AOF** (append-only file) - logs every write, better durability, slower. Can use both together.

3. **Q: How would you handle cache invalidation?**
   - A: **TTL** for time-based expiration, **write-through** for immediate invalidation on updates, **pub/sub** for distributed invalidation, **versioning** for gradual rollout, and **lazy deletion** for stale data.

### Practical

4. **Q: Design a distributed session store with Redis.**
   - Use hash for session data, sorted set for TTL management, pub/sub for session events, implement sliding expiration, handle session fixation attacks.

5. **Q: Implement a rate limiter using Redis.**
   - See RateLimiter class above - use sorted sets with timestamps, remove old entries, atomic counting with Lua scripts for accuracy.

---

## Best Practices

1. ✅ **Use connection pooling** (ioredis supports this)
2. ✅ **Set appropriate TTLs** to prevent memory bloat
3. ✅ **Use pipelining** for batch operations
4. ✅ **Monitor memory usage** with INFO command
5. ✅ **Use Redis Cluster** for high availability
6. ✅ **Implement retry logic** for transient failures
7. ✅ **Use Lua scripts** for atomic complex operations
8. ✅ **Cache only hot data** to optimize memory
9. ✅ **Use proper key naming** conventions (namespace:entity:id)
10. ✅ **Monitor slow queries** with SLOWLOG

---

**Next:** [Query Optimization](./06-query-optimization.md)
