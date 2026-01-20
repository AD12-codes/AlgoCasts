# Node.js Backend Development

## Overview

Node.js is a JavaScript runtime built on Chrome's V8 JavaScript engine, designed for building scalable network applications. It uses an event-driven, non-blocking I/O model that makes it ideal for high-volume, data-intensive applications like financial transaction systems in iGaming.

---

## Core Concepts

### 1. Event Loop

The event loop is Node.js's mechanism for handling asynchronous operations.

**Phases of the Event Loop:**

```typescript
/**
 * Event Loop Phases:
 * 1. Timers - executes callbacks scheduled by setTimeout() and setInterval()
 * 2. Pending Callbacks - executes I/O callbacks deferred to the next iteration
 * 3. Idle, Prepare - internal use only
 * 4. Poll - retrieves new I/O events
 * 5. Check - executes setImmediate() callbacks
 * 6. Close Callbacks - executes close event callbacks
 */

// Example demonstrating event loop phases
console.log('Start');

setTimeout(() => {
  console.log('Timeout 1');
}, 0);

setImmediate(() => {
  console.log('Immediate 1');
});

process.nextTick(() => {
  console.log('Next Tick 1');
});

Promise.resolve().then(() => {
  console.log('Promise 1');
});

console.log('End');

/**
 * Output:
 * Start
 * End
 * Next Tick 1
 * Promise 1
 * Timeout 1
 * Immediate 1
 */
```

### 2. Non-Blocking I/O

Node.js handles I/O operations asynchronously, allowing the server to handle thousands of concurrent connections.

```typescript
import { readFile } from 'fs/promises';
import { createServer } from 'http';

// Non-blocking file read
async function handleRequest(req, res) {
  try {
    // This doesn't block other requests
    const data = await readFile('./large-file.txt', 'utf-8');
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end(data);
  } catch (error) {
    res.writeHead(500);
    res.end('Error reading file');
  }
}

const server = createServer(handleRequest);
server.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

### 3. Streams

Streams are collections of data that might not be available all at once. Perfect for handling large datasets in financial systems.

```typescript
import { createReadStream, createWriteStream } from 'fs';
import { Transform } from 'stream';
import { pipeline } from 'stream/promises';

// Transform stream for processing transaction logs
class TransactionProcessor extends Transform {
  constructor() {
    super({ objectMode: true });
  }

  _transform(chunk: any, encoding: string, callback: Function) {
    try {
      const line = chunk.toString();
      const transaction = JSON.parse(line);
      
      // Process transaction (e.g., calculate fees)
      if (transaction.amount > 0) {
        transaction.fee = transaction.amount * 0.02; // 2% fee
        transaction.netAmount = transaction.amount - transaction.fee;
        
        this.push(JSON.stringify(transaction) + '\n');
      }
      
      callback();
    } catch (error) {
      callback(error);
    }
  }
}

// Process large transaction file without loading entire file into memory
async function processTransactions() {
  const inputStream = createReadStream('./transactions.log');
  const outputStream = createWriteStream('./processed-transactions.log');
  const processor = new TransactionProcessor();

  await pipeline(inputStream, processor, outputStream);
  console.log('Transaction processing complete');
}

// Example: Backpressure handling
import { Readable, Writable } from 'stream';

class SlowConsumer extends Writable {
  async _write(chunk: any, encoding: string, callback: Function) {
    // Simulate slow database write
    await new Promise(resolve => setTimeout(resolve, 100));
    console.log('Processed:', chunk.toString());
    callback();
  }
}

const fastProducer = new Readable({
  read() {
    // Generate data quickly
    this.push(`Transaction ${Date.now()}\n`);
  }
});

const slowConsumer = new SlowConsumer();

// Node.js automatically handles backpressure
fastProducer.pipe(slowConsumer);
```

---

## Advanced Patterns for Financial Systems

### 1. Worker Threads for CPU-Intensive Tasks

```typescript
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';

// Main thread
if (isMainThread) {
  // Calculate complex financial metrics using worker threads
  async function calculateRiskMetrics(transactions: any[]) {
    const chunkSize = Math.ceil(transactions.length / 4);
    const chunks = [];
    
    for (let i = 0; i < transactions.length; i += chunkSize) {
      chunks.push(transactions.slice(i, i + chunkSize));
    }

    const workers = chunks.map(chunk => {
      return new Promise((resolve, reject) => {
        const worker = new Worker(__filename, {
          workerData: chunk
        });

        worker.on('message', resolve);
        worker.on('error', reject);
        worker.on('exit', (code) => {
          if (code !== 0) {
            reject(new Error(`Worker stopped with exit code ${code}`));
          }
        });
      });
    });

    const results = await Promise.all(workers);
    return results.flat();
  }

  // Usage
  const transactions = [
    { id: 1, amount: 1000, userId: 'user1', timestamp: Date.now() },
    { id: 2, amount: 2500, userId: 'user2', timestamp: Date.now() },
    // ... thousands more
  ];

  calculateRiskMetrics(transactions).then(metrics => {
    console.log('Risk metrics calculated:', metrics);
  });
} else {
  // Worker thread
  const transactions = workerData;
  
  const metrics = transactions.map(tx => {
    // Complex calculation (e.g., fraud detection scoring)
    const riskScore = calculateRiskScore(tx);
    return { transactionId: tx.id, riskScore };
  });

  parentPort?.postMessage(metrics);
}

function calculateRiskScore(transaction: any): number {
  // Simulate complex calculation
  let score = 0;
  if (transaction.amount > 10000) score += 50;
  if (transaction.amount > 50000) score += 30;
  // More complex logic...
  return score;
}
```

### 2. Cluster Module for Scaling

```typescript
import cluster from 'cluster';
import os from 'os';
import { createServer } from 'http';

const numCPUs = os.cpus().length;

if (cluster.isPrimary) {
  console.log(`Primary ${process.pid} is running`);

  // Fork workers
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }

  // Handle worker crashes
  cluster.on('exit', (worker, code, signal) => {
    console.log(`Worker ${worker.process.pid} died. Restarting...`);
    cluster.fork();
  });

  // Monitor cluster health
  setInterval(() => {
    const workers = Object.values(cluster.workers || {});
    console.log(`Active workers: ${workers.length}`);
  }, 10000);

} else {
  // Workers share the same TCP connection
  const server = createServer((req, res) => {
    // Handle casino transactions
    if (req.url === '/api/transaction') {
      handleTransaction(req, res);
    } else {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  server.listen(3000, () => {
    console.log(`Worker ${process.pid} started`);
  });
}

async function handleTransaction(req: any, res: any) {
  // Process transaction
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    status: 'success',
    workerId: process.pid
  }));
}
```

### 3. Performance Monitoring

```typescript
import { performance, PerformanceObserver } from 'perf_hooks';

// Monitor async operations
const obs = new PerformanceObserver((items) => {
  items.getEntries().forEach((entry) => {
    console.log(`${entry.name}: ${entry.duration}ms`);
    
    // Alert if transaction processing takes too long
    if (entry.name === 'transaction-processing' && entry.duration > 100) {
      console.warn('⚠️ Slow transaction detected:', entry.duration);
      // Send alert to monitoring system
    }
  });
});
obs.observe({ entryTypes: ['measure'] });

async function processTransaction(transactionId: string) {
  performance.mark('tx-start');
  
  try {
    // Simulate transaction processing
    await new Promise(resolve => setTimeout(resolve, 50));
    
    performance.mark('tx-end');
    performance.measure('transaction-processing', 'tx-start', 'tx-end');
    
    return { success: true, transactionId };
  } catch (error) {
    console.error('Transaction failed:', error);
    throw error;
  }
}

// Memory monitoring for detecting leaks
function monitorMemory() {
  const used = process.memoryUsage();
  
  console.log('Memory Usage:');
  for (let key in used) {
    console.log(`  ${key}: ${Math.round(used[key] / 1024 / 1024 * 100) / 100} MB`);
  }

  // Alert if heap usage exceeds threshold
  if (used.heapUsed > 500 * 1024 * 1024) { // 500MB
    console.warn('⚠️ High memory usage detected');
  }
}

setInterval(monitorMemory, 30000); // Every 30 seconds
```

---

## Error Handling Best Practices

### 1. Operational vs Programmer Errors

```typescript
// Operational errors (expected, can be handled)
class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

class InsufficientFundsError extends Error {
  constructor(
    public userId: string,
    public required: number,
    public available: number
  ) {
    super(`Insufficient funds: required ${required}, available ${available}`);
    this.name = 'InsufficientFundsError';
  }
}

// Global error handler
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  
  // Log to error tracking service
  logErrorToService(error);
  
  // Graceful shutdown
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  
  logErrorToService(reason);
  
  process.exit(1);
});

// Graceful shutdown
async function gracefulShutdown(signal: string) {
  console.log(`\n${signal} received, starting graceful shutdown...`);
  
  // Stop accepting new requests
  server.close(() => {
    console.log('HTTP server closed');
  });
  
  // Close database connections
  await closeDatabase();
  
  // Close message queue connections
  await closeMessageQueue();
  
  console.log('Graceful shutdown complete');
  process.exit(0);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

function logErrorToService(error: any) {
  // Send to external logging service (e.g., Sentry, DataDog)
  console.error('Error logged to service:', error);
}

async function closeDatabase() {
  // Implement database closure
  console.log('Database connections closed');
}

async function closeMessageQueue() {
  // Implement message queue closure
  console.log('Message queue connections closed');
}

// Declare server variable for graceful shutdown
const server = createServer();
```

### 2. Domain-Specific Error Handling

```typescript
interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: 'deposit' | 'withdrawal' | 'bet' | 'win';
}

class TransactionService {
  async processTransaction(tx: Transaction): Promise<void> {
    try {
      await this.validateTransaction(tx);
      await this.checkBalance(tx);
      await this.executeTransaction(tx);
      await this.notifyUser(tx);
    } catch (error) {
      if (error instanceof ValidationError) {
        // Log and return error to client
        console.warn('Validation failed:', error.message);
        throw error;
      } else if (error instanceof InsufficientFundsError) {
        // Business logic error
        console.warn('Insufficient funds:', error.message);
        throw error;
      } else {
        // Unexpected error - log and alert
        console.error('Unexpected error processing transaction:', error);
        await this.alertOps(error);
        throw new Error('Transaction processing failed');
      }
    }
  }

  private async validateTransaction(tx: Transaction): Promise<void> {
    if (!tx.userId || !tx.amount || tx.amount <= 0) {
      throw new ValidationError('Invalid transaction data');
    }
  }

  private async checkBalance(tx: Transaction): Promise<void> {
    // Simulate balance check
    const balance = await this.getBalance(tx.userId);
    
    if (tx.type === 'withdrawal' && balance < tx.amount) {
      throw new InsufficientFundsError(tx.userId, tx.amount, balance);
    }
  }

  private async getBalance(userId: string): Promise<number> {
    // Simulate database query
    return 1000;
  }

  private async executeTransaction(tx: Transaction): Promise<void> {
    // Execute transaction
    console.log('Transaction executed:', tx.id);
  }

  private async notifyUser(tx: Transaction): Promise<void> {
    // Send notification
    console.log('User notified:', tx.userId);
  }

  private async alertOps(error: any): Promise<void> {
    // Alert operations team
    console.error('🚨 Ops alert:', error);
  }
}
```

---

## Performance Optimization

### 1. Connection Pooling

```typescript
import { Pool } from 'pg';

// Database connection pool
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'casino_db',
  user: 'postgres',
  password: 'password',
  max: 20, // Maximum number of clients
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Monitor pool health
pool.on('connect', () => {
  console.log('New client connected to pool');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

// Use pool for transactions
async function executeTransaction(userId: string, amount: number) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const deductResult = await client.query(
      'UPDATE accounts SET balance = balance - $1 WHERE user_id = $2 RETURNING balance',
      [amount, userId]
    );
    
    if (deductResult.rows[0].balance < 0) {
      throw new Error('Insufficient funds');
    }
    
    await client.query(
      'INSERT INTO transactions (user_id, amount, type) VALUES ($1, $2, $3)',
      [userId, amount, 'withdrawal']
    );
    
    await client.query('COMMIT');
    
    return { success: true };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release(); // Return client to pool
  }
}
```

### 2. Caching with LRU

```typescript
class LRUCache<K, V> {
  private cache = new Map<K, V>();
  private maxSize: number;

  constructor(maxSize: number) {
    this.maxSize = maxSize;
  }

  get(key: K): V | undefined {
    if (!this.cache.has(key)) return undefined;
    
    // Move to end (most recently used)
    const value = this.cache.get(key)!;
    this.cache.delete(key);
    this.cache.set(key, value);
    
    return value;
  }

  set(key: K, value: V): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      // Remove oldest (first) item
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    
    this.cache.set(key, value);
  }

  has(key: K): boolean {
    return this.cache.has(key);
  }

  clear(): void {
    this.cache.clear();
  }
}

// Usage in service
class UserService {
  private cache = new LRUCache<string, any>(1000);

  async getUserBalance(userId: string): Promise<number> {
    // Check cache first
    const cached = this.cache.get(`balance:${userId}`);
    if (cached !== undefined) {
      console.log('Cache hit');
      return cached;
    }

    // Fetch from database
    const balance = await this.fetchBalanceFromDB(userId);
    
    // Cache for 60 seconds
    this.cache.set(`balance:${userId}`, balance);
    setTimeout(() => {
      this.cache.delete(`balance:${userId}`);
    }, 60000);

    return balance;
  }

  private async fetchBalanceFromDB(userId: string): Promise<number> {
    // Database query
    return 1000;
  }
}
```

---

## Interview Questions

### Conceptual

1. **Q: Explain the event loop and how it enables Node.js to handle concurrent operations.**
   - A: The event loop processes callbacks from different phases (timers, I/O, immediates). While JavaScript is single-threaded, libuv handles I/O operations asynchronously in the background, allowing Node.js to handle thousands of concurrent connections.

2. **Q: What's the difference between `setImmediate()` and `process.nextTick()`?**
   - A: `process.nextTick()` executes before the event loop continues, making it higher priority. `setImmediate()` executes in the Check phase of the event loop. `nextTick` can cause I/O starvation if used incorrectly.

3. **Q: How would you handle memory leaks in a Node.js application processing millions of transactions?**
   - A: Monitor heap usage with `process.memoryUsage()`, use heap snapshots to identify leaks, ensure proper cleanup of event listeners, close database connections, clear timers/intervals, and use streams for large data processing instead of loading everything into memory.

### Practical

4. **Q: Design a system to process 100,000 financial transactions per second using Node.js.**
   - A: Use cluster module to utilize all CPU cores, implement connection pooling for databases, use streams for data processing, implement caching (Redis), use message queues (RabbitMQ/Kafka) for async processing, and monitor with APM tools.

5. **Q: How do you ensure data consistency when processing concurrent transactions?**
   - A: Use database transactions with proper isolation levels, implement optimistic/pessimistic locking, use message queues for sequential processing of critical operations, and implement idempotency keys to prevent duplicate transactions.

---

## Best Practices for iGaming/Financial Systems

1. ✅ **Always use database transactions** for financial operations
2. ✅ **Implement idempotency** to handle duplicate requests
3. ✅ **Log everything** - transactions, errors, performance metrics
4. ✅ **Use connection pooling** to manage database connections
5. ✅ **Implement circuit breakers** for external service calls
6. ✅ **Monitor memory and CPU usage** continuously
7. ✅ **Handle errors gracefully** with proper error types
8. ✅ **Use streams** for processing large datasets
9. ✅ **Implement rate limiting** to prevent abuse
10. ✅ **Graceful shutdown** to prevent data loss

---

## Additional Resources

- [Node.js Official Documentation](https://nodejs.org/docs)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- Event Loop Deep Dive: [Node.js Event Loop](https://nodejs.org/en/docs/guides/event-loop-timers-and-nexttick/)

---

**Next:** [TypeScript Fundamentals](./02-typescript.md)
