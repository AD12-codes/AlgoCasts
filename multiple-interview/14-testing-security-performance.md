# Testing, Security & Performance

## Unit Testing (Jest)

### Basic Setup

```typescript
// jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/*.spec.ts', '**/*.test.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/*.interface.ts'
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  }
};
```

### Test Examples

```typescript
// transaction.service.spec.ts
import { TransactionService } from './transaction.service';
import { TransactionRepository } from './transaction.repository';

// Mock repository
jest.mock('./transaction.repository');

describe('TransactionService', () => {
  let service: TransactionService;
  let repository: jest.Mocked<TransactionRepository>;

  beforeEach(() => {
    repository = new TransactionRepository() as jest.Mocked<TransactionRepository>;
    service = new TransactionService(repository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createTransaction', () => {
    it('should create a valid transaction', async () => {
      const input = {
        userId: 'user-1',
        amount: 100,
        type: 'deposit'
      };

      repository.save.mockResolvedValue({
        id: 'tx-1',
        ...input,
        status: 'pending'
      });

      const result = await service.createTransaction(input);

      expect(result).toHaveProperty('id');
      expect(result.status).toBe('pending');
      expect(repository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: input.userId,
          amount: input.amount,
          type: input.type
        })
      );
    });

    it('should reject negative amounts', async () => {
      const input = {
        userId: 'user-1',
        amount: -100,
        type: 'deposit'
      };

      await expect(service.createTransaction(input))
        .rejects
        .toThrow('Amount must be positive');

      expect(repository.save).not.toHaveBeenCalled();
    });

    it('should reject withdrawal with insufficient funds', async () => {
      const input = {
        userId: 'user-1',
        amount: 1000,
        type: 'withdrawal'
      };

      repository.getBalance.mockResolvedValue(500);

      await expect(service.createTransaction(input))
        .rejects
        .toThrow('Insufficient funds');
    });
  });

  describe('processTransaction', () => {
    it('should update transaction status to completed', async () => {
      const transaction = {
        id: 'tx-1',
        userId: 'user-1',
        amount: 100,
        status: 'pending'
      };

      repository.findById.mockResolvedValue(transaction);
      repository.save.mockResolvedValue({ ...transaction, status: 'completed' });

      await service.processTransaction('tx-1');

      expect(repository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'completed' })
      );
    });
  });
});

// Test doubles examples
describe('Test Doubles', () => {
  // Spy - tracks calls
  it('should call external service', () => {
    const spy = jest.spyOn(externalService, 'notify');
    service.sendNotification('user-1');
    expect(spy).toHaveBeenCalledWith('user-1');
  });

  // Stub - returns predefined values
  it('should use stubbed value', () => {
    jest.spyOn(dateService, 'now').mockReturnValue(1234567890);
    const result = service.getTimestamp();
    expect(result).toBe(1234567890);
  });

  // Mock - full behavior replacement
  it('should use mocked implementation', () => {
    const mock = jest.fn().mockImplementation((x) => x * 2);
    expect(mock(5)).toBe(10);
    expect(mock).toHaveBeenCalledWith(5);
  });
});
```

---

## E2E Testing

### Supertest for API Testing

```typescript
// transaction.e2e.spec.ts
import request from 'supertest';
import { app } from './app';
import { setupTestDatabase, cleanupTestDatabase } from './test-helpers';

describe('Transaction API (E2E)', () => {
  let authToken: string;

  beforeAll(async () => {
    await setupTestDatabase();
    
    // Login to get token
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'password' });
    
    authToken = response.body.token;
  });

  afterAll(async () => {
    await cleanupTestDatabase();
  });

  describe('POST /api/transactions', () => {
    it('should create a transaction', async () => {
      const response = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          amount: 100,
          type: 'deposit'
        })
        .expect(201);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          amount: 100,
          type: 'deposit',
          status: 'pending'
        }
      });
    });

    it('should reject unauthenticated requests', async () => {
      await request(app)
        .post('/api/transactions')
        .send({ amount: 100, type: 'deposit' })
        .expect(401);
    });

    it('should validate input', async () => {
      const response = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ amount: -100, type: 'deposit' })
        .expect(400);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/transactions', () => {
    beforeEach(async () => {
      // Seed test data
      await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ amount: 100, type: 'deposit' });
    });

    it('should list transactions', async () => {
      const response = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should filter by type', async () => {
      const response = await request(app)
        .get('/api/transactions?type=deposit')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data.every(tx => tx.type === 'deposit')).toBe(true);
    });

    it('should paginate results', async () => {
      const response = await request(app)
        .get('/api/transactions?limit=10&page=1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.metadata).toMatchObject({
        page: 1,
        limit: 10
      });
    });
  });
});
```

---

## Security Best Practices

### 1. Authentication & Authorization

```typescript
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

// Password hashing
class AuthService {
  async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  generateToken(userId: string, role: string): string {
    return jwt.sign(
      { userId, role },
      process.env.JWT_SECRET!,
      { expiresIn: '7d', issuer: 'casino-api' }
    );
  }

  verifyToken(token: string): { userId: string; role: string } {
    try {
      return jwt.verify(token, process.env.JWT_SECRET!) as any;
    } catch (error) {
      throw new Error('Invalid token');
    }
  }
}

// Middleware
import { Request, Response, NextFunction } from 'express';

interface AuthRequest extends Request {
  user?: { userId: string; role: string };
}

const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.substring(7);

  try {
    const authService = new AuthService();
    req.user = authService.verifyToken(token);
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

// Usage
app.get('/api/admin/users',
  authenticate,
  authorize('admin', 'superadmin'),
  (req, res) => {
    // Admin only endpoint
  }
);
```

### 2. Input Validation & Sanitization

```typescript
import { z } from 'zod';
import validator from 'validator';

// Schema validation with Zod
const CreateTransactionSchema = z.object({
  userId: z.string().uuid(),
  amount: z.number().positive().max(1000000),
  type: z.enum(['deposit', 'withdrawal', 'bet', 'win']),
  metadata: z.record(z.unknown()).optional()
});

app.post('/api/transactions', async (req, res) => {
  try {
    // Validate
    const data = CreateTransactionSchema.parse(req.body);

    // Sanitize
    const sanitized = {
      ...data,
      userId: validator.escape(data.userId),
    };

    // Process
    const transaction = await createTransaction(sanitized);
    res.json(transaction);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.errors
      });
    }
    res.status(500).json({ error: 'Internal error' });
  }
});

// SQL Injection Prevention
// BAD - vulnerable
const query = `SELECT * FROM users WHERE email = '${email}'`;

// GOOD - parameterized
const query = 'SELECT * FROM users WHERE email = $1';
const result = await pool.query(query, [email]);
```

### 3. Rate Limiting & DDoS Protection

```typescript
import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { createClient } from 'redis';

const redisClient = createClient();

// Global rate limit
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    client: redisClient,
    prefix: 'rl:global:'
  })
});

// Stricter limit for authentication
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // 5 attempts
  skipSuccessfulRequests: true,
  message: 'Too many login attempts, please try again later'
});

// Per-user limit
const createAccountLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  keyGenerator: (req) => req.ip,
  message: 'Too many accounts created from this IP'
});

app.use('/api/', globalLimiter);
app.post('/api/auth/login', authLimiter, loginHandler);
app.post('/api/auth/register', createAccountLimiter, registerHandler);
```

### 4. Secure Headers

```typescript
import helmet from 'helmet';

app.use(helmet());

// Custom configuration
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:']
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));
```

### 5. Secrets Management

```typescript
// .env
DATABASE_URL=postgresql://user:pass@localhost/db
JWT_SECRET=your-secret-key
API_KEY=your-api-key

// config.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.string().transform(Number),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  API_KEY: z.string()
});

export const config = envSchema.parse(process.env);

// NEVER commit secrets to git
// Use environment variables or secret management services
// (AWS Secrets Manager, HashiCorp Vault, etc.)
```

---

## Performance Optimization

### 1. Database Query Optimization

```typescript
// BAD: N+1 queries
async function getUsersWithTransactions() {
  const users = await db.query('SELECT * FROM users');
  
  for (const user of users) {
    user.transactions = await db.query(
      'SELECT * FROM transactions WHERE user_id = $1',
      [user.id]
    );
  }
  
  return users;
}

// GOOD: Single query with JOIN
async function getUsersWithTransactions() {
  return db.query(`
    SELECT 
      u.*,
      json_agg(t.*) as transactions
    FROM users u
    LEFT JOIN transactions t ON u.id = t.user_id
    GROUP BY u.id
  `);
}

// BETTER: DataLoader for batching
import DataLoader from 'dataloader';

const transactionLoader = new DataLoader(async (userIds: string[]) => {
  const transactions = await db.query(
    'SELECT * FROM transactions WHERE user_id = ANY($1)',
    [userIds]
  );

  const grouped = transactions.rows.reduce((acc, tx) => {
    if (!acc[tx.user_id]) acc[tx.user_id] = [];
    acc[tx.user_id].push(tx);
    return acc;
  }, {});

  return userIds.map(id => grouped[id] || []);
});
```

### 2. Caching Strategies

```typescript
// Multi-layer caching
class CacheService {
  constructor(
    private redis: Redis,
    private memory: Map<string, any> = new Map()
  ) {}

  async get<T>(key: string): Promise<T | null> {
    // L1: Memory cache (fastest)
    if (this.memory.has(key)) {
      return this.memory.get(key);
    }

    // L2: Redis cache
    const cached = await this.redis.get(key);
    if (cached) {
      const value = JSON.parse(cached);
      this.memory.set(key, value);
      return value;
    }

    return null;
  }

  async set(key: string, value: any, ttl: number = 3600): Promise<void> {
    this.memory.set(key, value);
    await this.redis.setex(key, ttl, JSON.stringify(value));
  }

  async invalidate(key: string): Promise<void> {
    this.memory.delete(key);
    await this.redis.del(key);
  }
}

// Cache-aside pattern
async function getUserBalance(userId: string): Promise<number> {
  const cacheKey = `balance:${userId}`;
  
  // Try cache
  const cached = await cache.get<number>(cacheKey);
  if (cached !== null) {
    return cached;
  }

  // Query database
  const balance = await db.query(
    'SELECT balance FROM accounts WHERE user_id = $1',
    [userId]
  );

  // Cache result
  await cache.set(cacheKey, balance, 300); // 5 minutes
  
  return balance;
}
```

### 3. Response Compression

```typescript
import compression from 'compression';

app.use(compression({
  level: 6, // Compression level (0-9)
  threshold: 1024, // Only compress if > 1KB
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));
```

### 4. Connection Pooling

```typescript
import { Pool } from 'pg';

const pool = new Pool({
  max: 20, // Maximum connections
  min: 5, // Minimum connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  
  // Connection management
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000
});

// Monitor pool
pool.on('error', (err) => {
  console.error('Pool error:', err);
});

setInterval(() => {
  console.log('Pool status:', {
    total: pool.totalCount,
    idle: pool.idleCount,
    waiting: pool.waitingCount
  });
}, 30000);
```

### 5. Async/Parallel Processing

```typescript
// BAD: Sequential
async function processTransactions(transactions: Transaction[]) {
  for (const tx of transactions) {
    await processTransaction(tx);
    await sendNotification(tx);
    await updateAnalytics(tx);
  }
}

// GOOD: Parallel
async function processTransactions(transactions: Transaction[]) {
  await Promise.all(
    transactions.map(async (tx) => {
      await processTransaction(tx);
      
      // Independent operations in parallel
      await Promise.all([
        sendNotification(tx),
        updateAnalytics(tx)
      ]);
    })
  );
}

// BETTER: Batch processing
async function processTransactionsBatch(transactions: Transaction[]) {
  const batchSize = 100;
  
  for (let i = 0; i < transactions.length; i += batchSize) {
    const batch = transactions.slice(i, i + batchSize);
    await Promise.all(batch.map(processTransaction));
  }
}
```

---

## Monitoring & Logging

```typescript
import winston from 'winston';
import prometheus from 'prom-client';

// Structured logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'transaction-api' },
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

// Metrics
const httpRequestDuration = new prometheus.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status']
});

const transactionCounter = new prometheus.Counter({
  name: 'transactions_total',
  help: 'Total number of transactions',
  labelNames: ['type', 'status']
});

// Middleware
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    
    httpRequestDuration.labels(
      req.method,
      req.route?.path || req.path,
      res.statusCode.toString()
    ).observe(duration);

    logger.info('HTTP Request', {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration,
      userId: req.user?.id
    });
  });
  
  next();
});

// Metrics endpoint
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', prometheus.register.contentType);
  res.end(await prometheus.register.metrics());
});
```

---

## Interview Questions

**Q: How do you prevent SQL injection?**
- Use parameterized queries/prepared statements
- Never concatenate user input into queries
- Use ORM with proper escaping
- Validate and sanitize input

**Q: Explain JWT vs Session-based auth.**
- **JWT**: Stateless, self-contained, scales horizontally, can't revoke easily
- **Sessions**: Stateful, server-side storage, easy revocation, doesn't scale as well

**Q: How to handle sensitive data in logs?**
- Never log passwords, tokens, credit cards
- Mask/redact sensitive fields
- Use structured logging
- Separate security audit logs

**Q: Performance optimization strategies?**
- Database: Indexing, query optimization, connection pooling
- Caching: Redis, in-memory, CDN
- Code: Async/parallel, batching, pagination
- Infrastructure: Load balancing, horizontal scaling

---

**References:**
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)

**Next:** [Agile, Scrum & iGaming](./15-agile-igaming.md)
