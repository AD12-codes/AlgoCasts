# Node.js Interview Guide (Medium to Senior Level)

A comprehensive guide to Node.js interview questions with practical code examples.

---

## Table of Contents

1. [Core Concepts](#core-concepts)
2. [Event Loop & Async Programming](#event-loop--async-programming)
3. [Streams](#streams)
4. [Error Handling](#error-handling)
5. [Performance & Optimization](#performance--optimization)
6. [Security](#security)
7. [Testing](#testing)
8. [Architecture & Design](#architecture--design)

---

## Core Concepts

### Q1: Difference between `process.nextTick()` and `setImmediate()`

**Answer:** Both schedule async callbacks but at different event loop phases.

- `process.nextTick()`: Executes **before** event loop continues (after current operation)
- `setImmediate()`: Executes in **check phase** after I/O events

```javascript
console.log('Start');
setImmediate(() => console.log('setImmediate'));
process.nextTick(() => console.log('nextTick'));
console.log('End');
// Output: Start → End → nextTick → setImmediate
```

---

### Q2: Event Loop Phases

**Answer:** The event loop has 6 phases:

1. **Timers**: `setTimeout/setInterval` callbacks
2. **Pending callbacks**: I/O callbacks deferred
3. **Idle, prepare**: Internal use
4. **Poll**: Retrieve I/O events
5. **Check**: `setImmediate()` callbacks
6. **Close callbacks**: `socket.on('close')`

```javascript
const fs = require('fs');

setTimeout(() => console.log('setTimeout'), 0);
setImmediate(() => console.log('setImmediate'));

fs.readFile(__filename, () => {
  setTimeout(() => console.log('setTimeout in I/O'), 0);
  setImmediate(() => console.log('setImmediate in I/O'));
  process.nextTick(() => console.log('nextTick in I/O'));
});

process.nextTick(() => console.log('nextTick'));
```

---

### Q3: `module.exports` vs `exports`

**Answer:**
- `module.exports`: Actual export object
- `exports`: Reference to `module.exports`

```javascript
// ❌ WRONG - breaks reference
exports = { name: 'John' };

// ✅ CORRECT
exports.name = 'John';
module.exports = { name: 'John' };
module.exports.age = 30;
```

---

### Q4: What are Buffers?

**Answer:** Buffers handle binary data outside V8 heap.

**Use cases:** File I/O, network operations, cryptography, image processing

```javascript
const buf1 = Buffer.alloc(10);
const buf2 = Buffer.from('Hello', 'utf8');
const buf3 = Buffer.from([72, 101, 108, 108, 111]);

console.log(buf2.toString()); // 'Hello'
console.log(Buffer.concat([buf2, Buffer.from(' World')]).toString());
```

---

## Event Loop & Async Programming

### Q5: Callbacks vs Promises vs Async/Await

```javascript
const fs = require('fs').promises;

// 1. CALLBACKS (old, callback hell)
fs.readFile('file.txt', (err, data) => {
  if (err) return console.error(err);
  console.log(data);
});

// 2. PROMISES (chainable)
fs.readFile('file.txt', 'utf8')
  .then(data => console.log(data))
  .catch(err => console.error(err));

// 3. ASYNC/AWAIT (modern, clean)
async function readFile() {
  try {
    const data = await fs.readFile('file.txt', 'utf8');
    console.log(data);
  } catch (err) {
    console.error(err);
  }
}

// Parallel execution
const [data1, data2] = await Promise.all([
  fs.readFile('file1.txt'),
  fs.readFile('file2.txt')
]);
```

---

### Q6: Handling Race Conditions

```javascript
// Problem: Race condition
let counter = 0;
async function increment() {
  const current = counter;
  await delay(100);
  counter = current + 1; // Lost update!
}

// Solution 1: Mutex/Lock
class Mutex {
  constructor() {
    this.queue = [];
    this.locked = false;
  }
  
  async lock() {
    return new Promise(resolve => {
      if (!this.locked) {
        this.locked = true;
        resolve();
      } else {
        this.queue.push(resolve);
      }
    });
  }
  
  unlock() {
    if (this.queue.length > 0) {
      this.queue.shift()();
    } else {
      this.locked = false;
    }
  }
}

const mutex = new Mutex();

async function safeIncrement() {
  await mutex.lock();
  try {
    const current = counter;
    await delay(100);
    counter = current + 1;
  } finally {
    mutex.unlock();
  }
}

// Solution 2: Message Queue (Bull/BullMQ)
// Solution 3: Atomic operations (Redis INCR)
```

---

### Q7: Promise Combinators

```javascript
// Promise.all() - All must succeed
const results = await Promise.all([
  fetch('/api/1'),
  fetch('/api/2'),
  fetch('/api/3')
]); // Fails if any fails

// Promise.allSettled() - Wait for all, never fails
const results = await Promise.allSettled([
  fetch('/api/1'),
  fetch('/api/2')
]);
// [{ status: 'fulfilled', value: ... }, { status: 'rejected', reason: ... }]

// Promise.race() - First to settle wins
const result = await Promise.race([
  fetch('/api'),
  timeout(5000)
]); // Timeout after 5s

// Promise.any() - First success wins
const result = await Promise.any([
  fetch('/mirror1'),
  fetch('/mirror2'),
  fetch('/mirror3')
]); // Returns first successful
```

---

## Streams

### Q8: Stream Types and Usage

**Types:** Readable, Writable, Duplex, Transform

```javascript
const fs = require('fs');
const { Transform } = require('stream');

// 1. Readable Stream
const readable = fs.createReadStream('input.txt', {
  highWaterMark: 64 * 1024 // 64KB chunks
});

readable.on('data', chunk => console.log(`Got ${chunk.length} bytes`));
readable.on('end', () => console.log('Done'));
readable.on('error', err => console.error(err));

// 2. Piping (best practice)
fs.createReadStream('input.txt')
  .pipe(fs.createWriteStream('output.txt'));

// 3. Transform Stream
class UpperCaseTransform extends Transform {
  _transform(chunk, encoding, callback) {
    this.push(chunk.toString().toUpperCase());
    callback();
  }
}

fs.createReadStream('input.txt')
  .pipe(new UpperCaseTransform())
  .pipe(fs.createWriteStream('output.txt'));

// 4. Chain multiple transforms
const zlib = require('zlib');
fs.createReadStream('file.txt')
  .pipe(zlib.createGzip())
  .pipe(fs.createWriteStream('file.txt.gz'));
```

---

### Q9: Backpressure Handling

**Answer:** Backpressure occurs when data is produced faster than consumed.

```javascript
// ❌ WRONG - ignores backpressure
readable.on('data', chunk => {
  writable.write(chunk); // Ignores return value
});

// ✅ CORRECT - handles backpressure
readable.on('data', chunk => {
  const canContinue = writable.write(chunk);
  if (!canContinue) readable.pause();
});

writable.on('drain', () => readable.resume());

// ✅ BEST - use pipe (handles automatically)
readable.pipe(writable);
```

---

## Error Handling

### Q10: Error Handling Best Practices

```javascript
// 1. Custom Error Classes
class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
    this.statusCode = 400;
  }
}

class DatabaseError extends Error {
  constructor(message, query) {
    super(message);
    this.name = 'DatabaseError';
    this.query = query;
    this.statusCode = 500;
  }
}

// 2. Async Error Handling
async function processData(data) {
  try {
    if (!data.email) {
      throw new ValidationError('Email required', 'email');
    }
    await db.save(data);
  } catch (err) {
    console.error('Error:', err);
    throw err; // Re-throw if needed
  }
}

// 3. Express Error Middleware
function errorHandler(err, req, res, next) {
  console.error({
    error: err.message,
    stack: err.stack,
    url: req.url,
    timestamp: new Date().toISOString()
  });
  
  if (err instanceof ValidationError) {
    return res.status(400).json({ error: err.message, field: err.field });
  }
  
  res.status(500).json({ error: 'Internal server error' });
}

// 4. Global Error Handlers
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection:', reason);
  // Log to monitoring service
});

process.on('uncaughtException', err => {
  console.error('Uncaught Exception:', err);
  process.exit(1); // Crash and restart
});

// 5. Graceful Shutdown
const server = app.listen(3000);

process.on('SIGTERM', () => {
  console.log('SIGTERM received');
  server.close(() => {
    console.log('Server closed');
    mongoose.connection.close(false, () => {
      process.exit(0);
    });
  });
  
  setTimeout(() => process.exit(1), 10000); // Force exit after 10s
});
```

---

## Performance & Optimization

### Q11: Performance Optimization Techniques

```javascript
// 1. CLUSTERING - Use all CPU cores
const cluster = require('cluster');
const os = require('os');

if (cluster.isMaster) {
  const numCPUs = os.cpus().length;
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
  cluster.on('exit', () => cluster.fork());
} else {
  app.listen(3000);
}

// 2. CACHING
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });

async function getUser(id) {
  const cached = cache.get(`user:${id}`);
  if (cached) return cached;
  
  const user = await db.users.findById(id);
  cache.set(`user:${id}`, user);
  return user;
}

// 3. CONNECTION POOLING
const { Pool } = require('pg');
const pool = new Pool({
  max: 20,
  min: 5,
  idleTimeoutMillis: 30000
});

// 4. COMPRESSION
const compression = require('compression');
app.use(compression());

// 5. BATCH OPERATIONS
// Bad: N+1 queries
async function getUsersWithPostsBad(userIds) {
  const users = [];
  for (const id of userIds) {
    const user = await db.users.findById(id);
    const posts = await db.posts.findByUserId(id); // N queries!
    users.push({ ...user, posts });
  }
  return users;
}

// Good: 2 queries total
async function getUsersWithPostsGood(userIds) {
  const [users, posts] = await Promise.all([
    db.users.findByIds(userIds),
    db.posts.findByUserIds(userIds)
  ]);
  
  const postsMap = {};
  posts.forEach(post => {
    if (!postsMap[post.userId]) postsMap[post.userId] = [];
    postsMap[post.userId].push(post);
  });
  
  return users.map(user => ({
    ...user,
    posts: postsMap[user.id] || []
  }));
}

// 6. AVOID BLOCKING EVENT LOOP
async function processLargeArray(arr) {
  const chunkSize = 1000;
  const results = [];
  
  for (let i = 0; i < arr.length; i += chunkSize) {
    const chunk = arr.slice(i, i + chunkSize);
    results.push(...chunk.map(item => process(item)));
    await new Promise(resolve => setImmediate(resolve)); // Yield
  }
  
  return results;
}
```

---

## Security

### Q12: Common Security Issues and Prevention

```javascript
// 1. SQL INJECTION
// ❌ Bad
const query = `SELECT * FROM users WHERE username = '${username}'`;

// ✅ Good - Parameterized queries
const query = 'SELECT * FROM users WHERE username = $1';
db.query(query, [username]);

// 2. XSS PREVENTION
const helmet = require('helmet');
const xss = require('xss-clean');

app.use(helmet());
app.use(xss());

function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// 3. AUTHENTICATION & JWT
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

// Hash passwords
const hashedPassword = await bcrypt.hash(password, 10);

// Verify password
const isValid = await bcrypt.compare(password, hashedPassword);

// Create JWT
const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
  expiresIn: '24h'
});

// Verify JWT
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// 4. RATE LIMITING
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: 'Too many requests'
});

app.use('/api/', limiter);

// 5. INPUT VALIDATION
const Joi = require('joi');

const userSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  age: Joi.number().integer().min(0).max(120)
});

function validateUser(req, res, next) {
  const { error } = userSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  next();
}

// 6. CSRF PROTECTION
const csrf = require('csurf');
const csrfProtection = csrf({ cookie: true });

app.post('/api/transfer', csrfProtection, (req, res) => {
  // Protected from CSRF
});

// 7. SECURE HEADERS
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"]
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true
  }
}));

// 8. ENVIRONMENT VARIABLES
// Never hardcode secrets
require('dotenv').config();

const config = {
  dbUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  apiKey: process.env.API_KEY
};
```

---

## Testing

### Q13: Testing Strategies

```javascript
// 1. UNIT TESTING (Jest)
// user.service.js
class UserService {
  constructor(db) {
    this.db = db;
  }
  
  async getUser(id) {
    return this.db.users.findById(id);
  }
}

// user.service.test.js
describe('UserService', () => {
  let userService;
  let mockDb;
  
  beforeEach(() => {
    mockDb = {
      users: {
        findById: jest.fn()
      }
    };
    userService = new UserService(mockDb);
  });
  
  test('getUser returns user from database', async () => {
    const mockUser = { id: 1, name: 'John' };
    mockDb.users.findById.mockResolvedValue(mockUser);
    
    const result = await userService.getUser(1);
    
    expect(result).toEqual(mockUser);
    expect(mockDb.users.findById).toHaveBeenCalledWith(1);
  });
});

// 2. INTEGRATION TESTING (Supertest)
const request = require('supertest');
const app = require('./app');

describe('POST /api/users', () => {
  test('creates a new user', async () => {
    const response = await request(app)
      .post('/api/users')
      .send({ name: 'John', email: 'john@example.com' })
      .expect(201);
    
    expect(response.body).toHaveProperty('id');
    expect(response.body.name).toBe('John');
  });
  
  test('returns 400 for invalid data', async () => {
    await request(app)
      .post('/api/users')
      .send({ name: 'John' }) // Missing email
      .expect(400);
  });
});

// 3. MOCKING
jest.mock('./email.service');
const emailService = require('./email.service');

test('sends welcome email', async () => {
  emailService.send.mockResolvedValue(true);
  
  await userService.createUser({ email: 'test@example.com' });
  
  expect(emailService.send).toHaveBeenCalledWith(
    'test@example.com',
    'Welcome!'
  );
});

// 4. LOAD TESTING (Artillery)
// artillery.yml
/*
config:
  target: 'http://localhost:3000'
  phases:
    - duration: 60
      arrivalRate: 10
      
scenarios:
  - flow:
    - get:
        url: "/api/users"
*/

// Run: artillery run artillery.yml
```

---

## Architecture & Design

### Q14: Microservices Communication Patterns

```javascript
// 1. REST API
const express = require('express');
const axios = require('axios');

// User Service
app.get('/users/:id', async (req, res) => {
  const user = await db.users.findById(req.params.id);
  res.json(user);
});

// Order Service calls User Service
async function createOrder(userId, items) {
  const user = await axios.get(`http://user-service/users/${userId}`);
  const order = await db.orders.create({ userId, items });
  return order;
}

// 2. MESSAGE QUEUE (RabbitMQ)
const amqp = require('amqplib');

// Producer
async function publishMessage(queue, message) {
  const connection = await amqp.connect('amqp://localhost');
  const channel = await connection.createChannel();
  
  await channel.assertQueue(queue, { durable: true });
  channel.sendToQueue(queue, Buffer.from(JSON.stringify(message)), {
    persistent: true
  });
  
  await channel.close();
  await connection.close();
}

// Consumer
async function consumeMessages(queue, handler) {
  const connection = await amqp.connect('amqp://localhost');
  const channel = await connection.createChannel();
  
  await channel.assertQueue(queue, { durable: true });
  channel.prefetch(1);
  
  channel.consume(queue, async (msg) => {
    const content = JSON.parse(msg.content.toString());
    await handler(content);
    channel.ack(msg);
  });
}

// Usage
await publishMessage('order-queue', { orderId: 123, userId: 456 });

await consumeMessages('order-queue', async (order) => {
  await processOrder(order);
});

// 3. EVENT-DRIVEN (EventEmitter)
const EventEmitter = require('events');

class OrderService extends EventEmitter {
  async createOrder(data) {
    const order = await db.orders.create(data);
    this.emit('order:created', order);
    return order;
  }
}

const orderService = new OrderService();

// Listeners
orderService.on('order:created', async (order) => {
  await emailService.sendConfirmation(order.email);
});

orderService.on('order:created', async (order) => {
  await inventoryService.decreaseStock(order.items);
});

// 4. CQRS PATTERN
// Command (Write)
class CreateUserCommand {
  async execute(data) {
    const user = await db.users.create(data);
    await eventStore.append('user-created', user);
    return user;
  }
}

// Query (Read)
class GetUserQuery {
  async execute(id) {
    return await readDb.users.findById(id); // Read from replica
  }
}

// 5. SAGA PATTERN (Distributed Transactions)
class OrderSaga {
  async execute(orderData) {
    const compensations = [];
    
    try {
      // Step 1: Create order
      const order = await orderService.create(orderData);
      compensations.push(() => orderService.cancel(order.id));
      
      // Step 2: Reserve inventory
      await inventoryService.reserve(order.items);
      compensations.push(() => inventoryService.release(order.items));
      
      // Step 3: Process payment
      await paymentService.charge(order.total);
      compensations.push(() => paymentService.refund(order.total));
      
      return order;
    } catch (err) {
      // Rollback in reverse order
      for (const compensate of compensations.reverse()) {
        await compensate();
      }
      throw err;
    }
  }
}
```

---

### Q15: Design Patterns in Node.js

```javascript
// 1. SINGLETON
class Database {
  constructor() {
    if (Database.instance) {
      return Database.instance;
    }
    this.connection = null;
    Database.instance = this;
  }
  
  async connect() {
    if (!this.connection) {
      this.connection = await createConnection();
    }
    return this.connection;
  }
}

// 2. FACTORY
class UserFactory {
  createUser(type) {
    switch(type) {
      case 'admin':
        return new AdminUser();
      case 'guest':
        return new GuestUser();
      default:
        return new RegularUser();
    }
  }
}

// 3. OBSERVER
class Subject {
  constructor() {
    this.observers = [];
  }
  
  subscribe(observer) {
    this.observers.push(observer);
  }
  
  notify(data) {
    this.observers.forEach(observer => observer.update(data));
  }
}

// 4. MIDDLEWARE (Chain of Responsibility)
const middleware1 = (req, res, next) => {
  console.log('Middleware 1');
  next();
};

const middleware2 = (req, res, next) => {
  console.log('Middleware 2');
  next();
};

app.use(middleware1);
app.use(middleware2);

// 5. REPOSITORY PATTERN
class UserRepository {
  async findById(id) {
    return db.users.findOne({ id });
  }
  
  async save(user) {
    return db.users.create(user);
  }
  
  async update(id, data) {
    return db.users.update({ id }, data);
  }
}

class UserService {
  constructor(userRepo) {
    this.userRepo = userRepo;
  }
  
  async getUser(id) {
    return this.userRepo.findById(id);
  }
}
```

---

## Additional Topics

### Q16: Worker Threads

```javascript
const { Worker, isMainThread, parentPort } = require('worker_threads');

if (isMainThread) {
  // Main thread
  const worker = new Worker(__filename);
  
  worker.on('message', result => {
    console.log('Result:', result);
  });
  
  worker.postMessage({ task: 'heavy-computation', data: [1, 2, 3] });
} else {
  // Worker thread
  parentPort.on('message', ({ task, data }) => {
    const result = performHeavyComputation(data);
    parentPort.postMessage(result);
  });
}
```

### Q17: Memory Management

```javascript
// Check memory usage
console.log(process.memoryUsage());
// {
//   rss: Resident Set Size (total memory)
//   heapTotal: V8 heap total
//   heapUsed: V8 heap used
//   external: C++ objects
// }

// Heap snapshot
const v8 = require('v8');
const fs = require('fs');

const heapSnapshot = v8.writeHeapSnapshot();
console.log('Heap snapshot written to', heapSnapshot);

// Prevent memory leaks
// ❌ Bad - memory leak
global.cache = {};
setInterval(() => {
  global.cache[Date.now()] = new Array(1000000);
}, 100);

// ✅ Good - bounded cache
const LRU = require('lru-cache');
const cache = new LRU({ max: 500, maxAge: 60000 });
```

---

## Summary

This guide covers essential Node.js concepts for medium to senior level interviews:

- **Core**: Event loop, modules, buffers
- **Async**: Promises, async/await, race conditions
- **Streams**: Types, backpressure, piping
- **Errors**: Custom errors, graceful shutdown
- **Performance**: Clustering, caching, profiling
- **Security**: SQL injection, XSS, authentication
- **Testing**: Unit, integration, mocking
- **Architecture**: Microservices, patterns, CQRS

**Key Takeaways:**
1. Understand the event loop deeply
2. Master async patterns and error handling
3. Know when to use streams vs buffers
4. Implement security best practices
5. Design scalable architectures
6. Write testable, maintainable code
