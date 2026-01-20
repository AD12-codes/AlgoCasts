# Query Optimization

## Overview

Query optimization is crucial for financial systems handling millions of transactions. This guide covers techniques to analyze, optimize, and maintain high-performance database queries in PostgreSQL.

---

## Index Strategies

### 1. B-tree Indexes (Default)

```sql
-- Single column index
CREATE INDEX idx_transactions_user_id ON transactions(user_id);

-- Composite index (column order matters!)
CREATE INDEX idx_transactions_user_date ON transactions(user_id, created_at);

-- This query uses the index efficiently
SELECT * FROM transactions WHERE user_id = 'user1' AND created_at > '2024-01-01';

-- This query can use the index partially (only user_id)
SELECT * FROM transactions WHERE user_id = 'user1';

-- This query CANNOT use the index (created_at is second in index)
SELECT * FROM transactions WHERE created_at > '2024-01-01';

-- Expression index
CREATE INDEX idx_user_lower_email ON users(LOWER(email));
SELECT * FROM users WHERE LOWER(email) = 'user@example.com';

-- Partial index (filtered)
CREATE INDEX idx_pending_transactions
ON transactions(user_id)
WHERE status = 'pending';

-- Using pagila schema
CREATE INDEX idx_aptdata_name ON packages_apt_postgresql_org((aptdata ->> 'name'));

EXPLAIN ANALYZE
SELECT * FROM packages_apt_postgresql_org
WHERE aptdata ->> 'name' LIKE 'postgresql%';
```

### 2. GIN Indexes (JSONB, Arrays, Full-Text)

```sql
-- GIN index for JSONB
CREATE INDEX idx_aptdata_gin ON packages_apt_postgresql_org USING GIN (aptdata);

-- More efficient for specific queries
CREATE INDEX idx_aptdata_path ON packages_apt_postgresql_org
USING GIN (aptdata jsonb_path_ops);

-- Full-text search
CREATE INDEX idx_search_vector ON documents USING GIN (search_vector);

-- Array contains
CREATE INDEX idx_tags_gin ON articles USING GIN (tags);
SELECT * FROM articles WHERE tags @> ARRAY['postgresql', 'performance'];
```

### 3. BRIN Indexes (Block Range Indexes)

```sql
-- Excellent for large tables with natural ordering (timestamps, IDs)
CREATE INDEX idx_transactions_created_brin ON transactions
USING BRIN (created_at) WITH (pages_per_range = 128);

-- Much smaller than B-tree, fast for range queries
SELECT * FROM transactions
WHERE created_at BETWEEN '2024-01-01' AND '2024-01-31';
```

### 4. Hash Indexes

```sql
-- Good for equality comparisons only
CREATE INDEX idx_user_id_hash ON users USING HASH (user_id);

-- Use case: exact match lookups
SELECT * FROM users WHERE user_id = 'user123';

-- NOT good for range queries
-- SELECT * FROM users WHERE user_id > 'user123'; -- Won't use hash index
```

---

## Query Analysis

### 1. EXPLAIN ANALYZE Output

```sql
-- Example query
EXPLAIN (ANALYZE, BUFFERS, VERBOSE, FORMAT TEXT)
SELECT
  p.id,
  p.aptdata ->> 'name' AS name,
  p.aptdata ->> 'version' AS version,
  p.aptdata -> 'metadata' ->> 'size' AS size
FROM packages_apt_postgresql_org p
WHERE p.aptdata ->> 'architecture' = 'amd64'
  AND (p.aptdata -> 'metadata' ->> 'size')::bigint > 1000000
ORDER BY (p.aptdata -> 'metadata' ->> 'size')::bigint DESC
LIMIT 10;

/*
Reading EXPLAIN output:

1. Scan Types:
   - Seq Scan: Full table scan (bad for large tables)
   - Index Scan: Uses index, fetches rows
   - Index Only Scan: All data from index (best)
   - Bitmap Index Scan: Combines multiple indexes

2. Join Types:
   - Nested Loop: Good for small result sets
   - Hash Join: Good for large result sets, needs memory
   - Merge Join: Good for pre-sorted data

3. Cost:
   - Format: cost=startup..total
   - Lower is better
   - Relative, not absolute

4. Rows:
   - Estimated rows vs actual rows
   - Large difference indicates statistics need update

5. Width:
   - Average row size in bytes

6. Time:
   - Actual time in milliseconds
   - Planning time + Execution time

7. Buffers:
   - shared hit: found in cache
   - shared read: read from disk
   - shared written: written to disk
*/
```

### 2. Common Performance Issues

```typescript
// Query monitoring class
class QueryPerformanceMonitor {
  private slowQueryLog: Array<{
    query: string;
    duration: number;
    timestamp: Date;
  }> = [];

  async monitorQuery<T>(
    query: string,
    executor: () => Promise<T>,
    threshold: number = 100
  ): Promise<T> {
    const start = Date.now();

    try {
      const result = await executor();
      const duration = Date.now() - start;

      if (duration > threshold) {
        console.warn(`Slow query detected (${duration}ms):`, query);
        this.slowQueryLog.push({
          query,
          duration,
          timestamp: new Date(),
        });
      }

      return result;
    } catch (error) {
      console.error("Query failed:", query, error);
      throw error;
    }
  }

  getSlowQueries(limit: number = 10): any[] {
    return this.slowQueryLog
      .sort((a, b) => b.duration - a.duration)
      .slice(0, limit);
  }
}

// Usage
const monitor = new QueryPerformanceMonitor();

const users = await monitor.monitorQuery(
  "SELECT * FROM users WHERE status = $1",
  () => pool.query("SELECT * FROM users WHERE status = $1", ["active"])
);
```

---

## Optimization Techniques

### 1. Avoid N+1 Queries

```typescript
// BAD: N+1 queries
async function getUsersWithTransactionsBad() {
  const users = await pool.query("SELECT * FROM users");

  for (const user of users.rows) {
    // This executes a query for each user!
    const transactions = await pool.query(
      "SELECT * FROM transactions WHERE user_id = $1",
      [user.id]
    );
    user.transactions = transactions.rows;
  }

  return users.rows;
}

// GOOD: Single query with JOIN
async function getUsersWithTransactionsGood() {
  const result = await pool.query(`
    SELECT 
      u.*,
      json_agg(
        json_build_object(
          'id', t.id,
          'amount', t.amount,
          'type', t.type,
          'created_at', t.created_at
        )
      ) FILTER (WHERE t.id IS NOT NULL) AS transactions
    FROM users u
    LEFT JOIN transactions t ON u.id = t.user_id
    GROUP BY u.id
  `);

  return result.rows;
}

// BETTER: Use CTEs for complex queries
async function getUsersWithStats() {
  const result = await pool.query(`
    WITH user_stats AS (
      SELECT 
        user_id,
        COUNT(*) AS tx_count,
        SUM(CASE WHEN type = 'deposit' THEN amount ELSE 0 END) AS total_deposits,
        SUM(CASE WHEN type = 'withdrawal' THEN amount ELSE 0 END) AS total_withdrawals
      FROM transactions
      GROUP BY user_id
    )
    SELECT 
      u.*,
      COALESCE(s.tx_count, 0) AS transaction_count,
      COALESCE(s.total_deposits, 0) AS deposits,
      COALESCE(s.total_withdrawals, 0) AS withdrawals
    FROM users u
    LEFT JOIN user_stats s ON u.id = s.user_id
  `);

  return result.rows;
}
```

### 2. Batch Operations

```typescript
// BAD: Individual inserts
async function insertTransactionsBad(transactions: any[]) {
  for (const tx of transactions) {
    await pool.query(
      "INSERT INTO transactions (user_id, amount, type) VALUES ($1, $2, $3)",
      [tx.userId, tx.amount, tx.type]
    );
  }
}

// GOOD: Batch insert
async function insertTransactionsGood(transactions: any[]) {
  const values = transactions
    .map((tx, idx) => `($${idx * 3 + 1}, $${idx * 3 + 2}, $${idx * 3 + 3})`)
    .join(",");

  const params = transactions.flatMap((tx) => [tx.userId, tx.amount, tx.type]);

  await pool.query(
    `INSERT INTO transactions (user_id, amount, type) VALUES ${values}`,
    params
  );
}

// BETTER: Use COPY for bulk inserts
import { from as copyFrom } from "pg-copy-streams";
import { pipeline } from "stream/promises";

async function bulkInsertTransactions(transactions: any[]) {
  const client = await pool.connect();

  try {
    const stream = client.query(
      copyFrom("COPY transactions (user_id, amount, type) FROM STDIN CSV")
    );

    const csvData = transactions
      .map((tx) => `${tx.userId},${tx.amount},${tx.type}`)
      .join("\n");

    await pipeline(Readable.from([csvData]), stream);
  } finally {
    client.release();
  }
}
```

### 3. Pagination

```typescript
// BAD: OFFSET pagination (slow for large offsets)
async function getPaginatedTransactionsBad(page: number, limit: number) {
  const offset = (page - 1) * limit;

  return pool.query(
    "SELECT * FROM transactions ORDER BY created_at DESC LIMIT $1 OFFSET $2",
    [limit, offset]
  );
  // Problem: For page 1000 with limit 50, database must scan 50,000 rows!
}

// GOOD: Cursor-based pagination
async function getPaginatedTransactionsGood(
  lastId?: number,
  lastCreatedAt?: Date,
  limit: number = 50
) {
  if (!lastId || !lastCreatedAt) {
    // First page
    return pool.query(
      `SELECT * FROM transactions 
       ORDER BY created_at DESC, id DESC 
       LIMIT $1`,
      [limit]
    );
  }

  // Subsequent pages
  return pool.query(
    `SELECT * FROM transactions 
     WHERE (created_at, id) < ($1, $2)
     ORDER BY created_at DESC, id DESC 
     LIMIT $3`,
    [lastCreatedAt, lastId, limit]
  );
}

// Create composite index for cursor pagination
// CREATE INDEX idx_transactions_cursor ON transactions(created_at DESC, id DESC);
```

### 4. Materialized Views

```sql
-- Create materialized view for expensive aggregations
CREATE MATERIALIZED VIEW user_statistics AS
SELECT
  u.id AS user_id,
  u.email,
  COUNT(t.id) AS total_transactions,
  SUM(CASE WHEN t.type = 'deposit' THEN t.amount ELSE 0 END) AS total_deposits,
  SUM(CASE WHEN t.type = 'withdrawal' THEN t.amount ELSE 0 END) AS total_withdrawals,
  SUM(CASE WHEN t.type = 'deposit' THEN t.amount ELSE -t.amount END) AS current_balance,
  MAX(t.created_at) AS last_transaction_at
FROM users u
LEFT JOIN transactions t ON u.id = t.user_id
GROUP BY u.id, u.email;

-- Create index on materialized view
CREATE INDEX idx_user_stats_balance ON user_statistics(current_balance DESC);

-- Refresh materialized view
REFRESH MATERIALIZED VIEW user_statistics;

-- Refresh concurrently (doesn't block reads)
REFRESH MATERIALIZED VIEW CONCURRENTLY user_statistics;

-- Use in queries
SELECT * FROM user_statistics WHERE current_balance > 10000;
```

```typescript
// Automated refresh strategy
class MaterializedViewManager {
  constructor(private pool: any) {}

  async refreshView(
    viewName: string,
    concurrent: boolean = true
  ): Promise<void> {
    const start = Date.now();

    try {
      const query = concurrent
        ? `REFRESH MATERIALIZED VIEW CONCURRENTLY ${viewName}`
        : `REFRESH MATERIALIZED VIEW ${viewName}`;

      await this.pool.query(query);

      console.log(`Refreshed ${viewName} in ${Date.now() - start}ms`);
    } catch (error) {
      console.error(`Failed to refresh ${viewName}:`, error);
      throw error;
    }
  }

  startScheduledRefresh(viewName: string, intervalMs: number): NodeJS.Timeout {
    return setInterval(() => {
      this.refreshView(viewName, true).catch((err) => {
        console.error(`Scheduled refresh failed for ${viewName}:`, err);
      });
    }, intervalMs);
  }
}

// Usage
const viewManager = new MaterializedViewManager(pool);

// Refresh every 5 minutes
const refreshInterval = viewManager.startScheduledRefresh(
  "user_statistics",
  5 * 60 * 1000
);
```

---

## Connection Pooling

```typescript
import { Pool, PoolConfig } from "pg";

const poolConfig: PoolConfig = {
  host: "localhost",
  port: 5432,
  database: "casino_db",
  user: "postgres",
  password: "password",

  // Connection pool settings
  max: 20, // Maximum connections in pool
  min: 5, // Minimum connections to maintain
  idleTimeoutMillis: 30000, // Close idle connections after 30s
  connectionTimeoutMillis: 2000, // Wait 2s for available connection

  // Connection settings
  statement_timeout: 10000, // Query timeout: 10s
  query_timeout: 10000,

  // Keep-alive
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
};

const pool = new Pool(poolConfig);

// Monitor pool
pool.on("connect", (client) => {
  console.log("New client connected to pool");
});

pool.on("acquire", (client) => {
  console.log("Client acquired from pool");
});

pool.on("error", (err, client) => {
  console.error("Unexpected error on idle client", err);
  process.exit(-1);
});

pool.on("remove", (client) => {
  console.log("Client removed from pool");
});

// Pool statistics
function getPoolStats() {
  return {
    total: pool.totalCount,
    idle: pool.idleCount,
    waiting: pool.waitingCount,
  };
}

// Graceful shutdown
async function closePool() {
  await pool.end();
  console.log("Pool closed");
}

process.on("SIGTERM", closePool);
process.on("SIGINT", closePool);

// Query with automatic connection management
async function executeQuery(query: string, params: any[]) {
  const client = await pool.connect();

  try {
    return await client.query(query, params);
  } finally {
    client.release();
  }
}

// Transaction helper
async function withTransaction<T>(
  callback: (client: any) => Promise<T>
): Promise<T> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Usage
await withTransaction(async (client) => {
  await client.query(
    "UPDATE accounts SET balance = balance - $1 WHERE user_id = $2",
    [100, "user1"]
  );

  await client.query(
    "INSERT INTO transactions (user_id, amount, type) VALUES ($1, $2, $3)",
    ["user1", 100, "withdrawal"]
  );
});
```

---

## Query Patterns for iGaming

### 1. Real-time Balance Calculation

```sql
-- Using window functions for running balance
WITH transaction_history AS (
  SELECT
    id,
    user_id,
    amount,
    type,
    created_at,
    CASE
      WHEN type IN ('deposit', 'win') THEN amount
      WHEN type IN ('withdrawal', 'bet') THEN -amount
      ELSE 0
    END AS balance_change
  FROM transactions
  WHERE user_id = 'user1'
  ORDER BY created_at
)
SELECT
  *,
  SUM(balance_change) OVER (ORDER BY created_at) AS running_balance
FROM transaction_history;

-- Optimized with index
CREATE INDEX idx_tx_user_created ON transactions(user_id, created_at);
```

### 2. Top Performers Query

```sql
-- Efficient leaderboard query
WITH user_totals AS (
  SELECT
    user_id,
    SUM(CASE WHEN type = 'win' THEN amount ELSE 0 END) AS total_winnings,
    COUNT(*) FILTER (WHERE type = 'bet') AS total_bets,
    RANK() OVER (ORDER BY SUM(CASE WHEN type = 'win' THEN amount ELSE 0 END) DESC) AS rank
  FROM transactions
  WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
  GROUP BY user_id
)
SELECT
  u.email,
  ut.total_winnings,
  ut.total_bets,
  ut.rank
FROM user_totals ut
JOIN users u ON u.id = ut.user_id
WHERE ut.rank <= 100
ORDER BY ut.rank;

-- Index for performance
CREATE INDEX idx_tx_recent ON transactions(created_at) WHERE created_at >= CURRENT_DATE - INTERVAL '30 days';
```

### 3. Fraud Detection Query

```sql
-- Detect suspicious patterns
WITH suspicious_activity AS (
  SELECT
    user_id,
    COUNT(*) AS tx_count,
    SUM(amount) AS total_amount,
    COUNT(DISTINCT DATE_TRUNC('minute', created_at)) AS unique_minutes,
    ARRAY_AGG(DISTINCT ip_address) AS ip_addresses
  FROM transactions
  WHERE created_at >= NOW() - INTERVAL '1 hour'
  GROUP BY user_id
  HAVING
    COUNT(*) > 100 -- More than 100 transactions
    OR SUM(amount) > 100000 -- Total exceeds $100k
    OR COUNT(DISTINCT ip_address) > 5 -- Multiple IPs
)
SELECT
  u.email,
  u.id AS user_id,
  sa.*
FROM suspicious_activity sa
JOIN users u ON u.id = sa.user_id;
```

---

## Database Maintenance

```sql
-- Update statistics (run regularly)
ANALYZE transactions;
ANALYZE users;

-- Vacuum to reclaim space
VACUUM VERBOSE ANALYZE transactions;

-- Reindex to rebuild indexes
REINDEX TABLE transactions;
REINDEX INDEX CONCURRENTLY idx_transactions_user_date;

-- Check for bloat
SELECT
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
  n_live_tup,
  n_dead_tup,
  ROUND(n_dead_tup * 100.0 / NULLIF(n_live_tup + n_dead_tup, 0), 2) AS dead_ratio
FROM pg_stat_user_tables
WHERE n_dead_tup > 1000
ORDER BY n_dead_tup DESC;

-- Auto-vacuum settings (in postgresql.conf)
/*
autovacuum = on
autovacuum_max_workers = 4
autovacuum_vacuum_scale_factor = 0.1
autovacuum_analyze_scale_factor = 0.05
*/
```

---

## Interview Questions

### Conceptual

1. **Q: Explain the difference between VACUUM and VACUUM FULL.**

   - A: VACUUM reclaims space from dead tuples and marks it as reusable, doesn't shrink table size. VACUUM FULL rewrites entire table, reclaims all space, but requires exclusive lock and is much slower.

2. **Q: When should you use a covering index?**

   - A: When a query frequently accesses the same columns. A covering index includes all columns needed for the query, enabling Index Only Scans which are faster as they don't need to access the table.

3. **Q: How do you handle slow queries in production without restarting the database?**
   - A: Enable pg_stat_statements, identify slow queries, add indexes concurrently, update statistics with ANALYZE, use query hints if needed, implement connection pooling, and optimize application code.

### Practical

4. **Q: Optimize this query:**

   ```sql
   SELECT * FROM transactions
   WHERE DATE(created_at) = '2024-01-01';
   ```

   **A:** Problem: Function on column prevents index usage.

   ```sql
   -- Better: Use range query
   SELECT * FROM transactions
   WHERE created_at >= '2024-01-01'
     AND created_at < '2024-01-02';

   -- Index can be used
   CREATE INDEX idx_tx_created ON transactions(created_at);
   ```

5. **Q: Design indexes for a transaction table with high write load.**
   - Minimize indexes (each slows writes)
   - Use partial indexes for specific queries
   - Consider BRIN for timestamp columns
   - Batch writes when possible
   - Use separate read replicas for reporting

---

## Best Practices

1. ✅ **Always use EXPLAIN ANALYZE** before production
2. ✅ **Index foreign keys** by default
3. ✅ **Use composite indexes** wisely (consider column order)
4. ✅ **Monitor index usage** and remove unused indexes
5. ✅ **Use connection pooling** for all applications
6. ✅ **Implement cursor pagination** for large datasets
7. ✅ **Regular VACUUM and ANALYZE** for statistics
8. ✅ **Use prepared statements** for repeated queries
9. ✅ **Partition large tables** by date/range
10. ✅ **Monitor slow query log** continuously

---

**Next:** [RabbitMQ](./07-rabbitmq.md)
