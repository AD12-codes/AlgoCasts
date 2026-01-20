# PostgreSQL Deep Dive

## Overview

PostgreSQL is a powerful, open-source relational database system with strong ACID compliance, making it ideal for financial transaction systems in iGaming. It supports advanced features like JSONB, full-text search, and complex queries needed for analytics.

---

## Core Concepts

### 1. ACID Properties

```sql
-- Atomicity: All or nothing
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE user_id = 'user1';
UPDATE accounts SET balance = balance + 100 WHERE user_id = 'user2';
-- If either fails, both rollback
COMMIT;

-- Consistency: Database remains valid
ALTER TABLE transactions ADD CONSTRAINT positive_amount CHECK (amount > 0);

-- Isolation: Concurrent transactions don't interfere
SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;

-- Durability: Committed data persists
-- PostgreSQL uses WAL (Write-Ahead Logging) for durability
```

### 2. Transaction Isolation Levels

```sql
-- READ UNCOMMITTED (not supported in PostgreSQL, uses READ COMMITTED instead)
-- Can read uncommitted changes from other transactions

-- READ COMMITTED (PostgreSQL default)
BEGIN TRANSACTION ISOLATION LEVEL READ COMMITTED;
SELECT balance FROM accounts WHERE user_id = 'user1';
-- Sees only committed data
COMMIT;

-- REPEATABLE READ
-- Prevents non-repeatable reads but allows phantom reads
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ;
SELECT * FROM transactions WHERE user_id = 'user1';
-- Another transaction inserts new row
SELECT * FROM transactions WHERE user_id = 'user1';
-- Phantom read: sees new row
COMMIT;

-- SERIALIZABLE (strictest)
-- Prevents phantom reads, serializes transactions
BEGIN TRANSACTION ISOLATION LEVEL SERIALIZABLE;
SELECT SUM(amount) FROM transactions WHERE user_id = 'user1';
-- Ensures no concurrent modifications
COMMIT;
```

---

## Working with JSONB (Using pagila-schema-jsonb.sql)

```sql
-- Our schema has tables with JSONB columns
-- packages_apt_postgresql_org (id, last_updated, aptdata JSONB)
-- packages_yum_postgresql_org (id, last_updated, yumdata JSONB)

-- 1. Insert JSONB data
INSERT INTO packages_apt_postgresql_org (aptdata) VALUES (
  '{
    "name": "postgresql-15",
    "version": "15.3",
    "architecture": "amd64",
    "dependencies": ["libc6", "libssl3"],
    "metadata": {
      "maintainer": "PostgreSQL Team",
      "size": 5242880,
      "installed": true
    }
  }'::jsonb
);

-- 2. Query JSONB data
-- Extract field using ->  (returns JSONB)
SELECT aptdata -> 'name' AS package_name
FROM packages_apt_postgresql_org;

-- Extract field using ->> (returns TEXT)
SELECT aptdata ->> 'name' AS package_name
FROM packages_apt_postgresql_org;

-- 3. Nested field access
SELECT aptdata -> 'metadata' ->> 'maintainer' AS maintainer
FROM packages_apt_postgresql_org;

-- 4. Filter by JSONB field
SELECT *
FROM packages_apt_postgresql_org
WHERE aptdata ->> 'architecture' = 'amd64';

-- 5. Check if JSON key exists
SELECT *
FROM packages_apt_postgresql_org
WHERE aptdata ? 'dependencies';

-- 6. Check if any array element matches
SELECT *
FROM packages_apt_postgresql_org
WHERE aptdata -> 'dependencies' ? 'libc6';

-- 7. Contains operator (@>)
SELECT *
FROM packages_apt_postgresql_org
WHERE aptdata @> '{"architecture": "amd64"}';

-- 8. Contained by operator (<@)
SELECT *
FROM packages_apt_postgresql_org
WHERE '{"name": "postgresql-15"}' <@ aptdata;

-- 9. Update JSONB field
UPDATE packages_apt_postgresql_org
SET aptdata = jsonb_set(
  aptdata,
  '{metadata, installed}',
  'false'::jsonb
)
WHERE aptdata ->> 'name' = 'postgresql-15';

-- 10. Add new field to JSONB
UPDATE packages_apt_postgresql_org
SET aptdata = aptdata || '{"download_url": "https://example.com/package.deb"}'::jsonb
WHERE id = 1;

-- 11. Remove field from JSONB
UPDATE packages_apt_postgresql_org
SET aptdata = aptdata - 'download_url'
WHERE id = 1;

-- 12. Array operations in JSONB
-- Add element to array
UPDATE packages_apt_postgresql_org
SET aptdata = jsonb_set(
  aptdata,
  '{dependencies}',
  (aptdata -> 'dependencies') || '["libpq5"]'::jsonb
)
WHERE id = 1;

-- 13. Expand JSONB array to rows
SELECT 
  id,
  jsonb_array_elements_text(aptdata -> 'dependencies') AS dependency
FROM packages_apt_postgresql_org
WHERE aptdata ? 'dependencies';

-- 14. Aggregate JSONB data
SELECT 
  aptdata ->> 'architecture' AS arch,
  COUNT(*) AS package_count,
  jsonb_agg(aptdata ->> 'name') AS packages
FROM packages_apt_postgresql_org
GROUP BY aptdata ->> 'architecture';

-- 15. Create GIN index for faster JSONB queries
CREATE INDEX idx_aptdata_gin ON packages_apt_postgresql_org USING GIN (aptdata);

-- GIN index supports these operators: @>, ?, ?|, ?&
CREATE INDEX idx_aptdata_path ON packages_apt_postgresql_org 
  USING GIN (aptdata jsonb_path_ops);
```

---

## Advanced Query Techniques

### 1. Window Functions

```sql
-- For financial transaction analysis

-- Create sample transaction table
CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(50),
  amount DECIMAL(10, 2),
  type VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample data
INSERT INTO transactions (user_id, amount, type) VALUES
('user1', 100, 'deposit'),
('user1', -50, 'withdrawal'),
('user1', 200, 'deposit'),
('user2', 150, 'deposit'),
('user2', -30, 'withdrawal');

-- ROW_NUMBER: Assign unique row number
SELECT 
  *,
  ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at) AS tx_number
FROM transactions;

-- RANK: Rank with gaps for ties
SELECT 
  user_id,
  amount,
  RANK() OVER (ORDER BY amount DESC) AS rank
FROM transactions;

-- DENSE_RANK: Rank without gaps
SELECT 
  user_id,
  amount,
  DENSE_RANK() OVER (ORDER BY amount DESC) AS dense_rank
FROM transactions;

-- NTILE: Divide into N groups
SELECT 
  user_id,
  amount,
  NTILE(3) OVER (ORDER BY amount) AS quartile
FROM transactions;

-- LAG: Access previous row
SELECT 
  user_id,
  amount,
  created_at,
  LAG(amount) OVER (PARTITION BY user_id ORDER BY created_at) AS prev_amount,
  amount - LAG(amount) OVER (PARTITION BY user_id ORDER BY created_at) AS diff
FROM transactions;

-- LEAD: Access next row
SELECT 
  user_id,
  amount,
  LEAD(amount) OVER (PARTITION BY user_id ORDER BY created_at) AS next_amount
FROM transactions;

-- Running total
SELECT 
  user_id,
  amount,
  SUM(amount) OVER (PARTITION BY user_id ORDER BY created_at 
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_balance
FROM transactions;

-- Moving average (last 3 transactions)
SELECT 
  user_id,
  amount,
  created_at,
  AVG(amount) OVER (PARTITION BY user_id ORDER BY created_at 
    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS moving_avg
FROM transactions;

-- FIRST_VALUE and LAST_VALUE
SELECT 
  user_id,
  amount,
  FIRST_VALUE(amount) OVER (PARTITION BY user_id ORDER BY created_at) AS first_tx,
  LAST_VALUE(amount) OVER (PARTITION BY user_id ORDER BY created_at 
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS last_tx
FROM transactions;
```

### 2. Common Table Expressions (CTEs)

```sql
-- Simple CTE
WITH user_totals AS (
  SELECT 
    user_id,
    SUM(amount) AS total_amount,
    COUNT(*) AS tx_count
  FROM transactions
  GROUP BY user_id
)
SELECT *
FROM user_totals
WHERE total_amount > 100;

-- Recursive CTE - Generate series
WITH RECURSIVE date_series AS (
  -- Base case
  SELECT CURRENT_DATE AS date
  UNION ALL
  -- Recursive case
  SELECT date + INTERVAL '1 day'
  FROM date_series
  WHERE date < CURRENT_DATE + INTERVAL '30 days'
)
SELECT * FROM date_series;

-- Multiple CTEs
WITH 
deposits AS (
  SELECT user_id, SUM(amount) AS total_deposits
  FROM transactions
  WHERE type = 'deposit'
  GROUP BY user_id
),
withdrawals AS (
  SELECT user_id, SUM(ABS(amount)) AS total_withdrawals
  FROM transactions
  WHERE type = 'withdrawal'
  GROUP BY user_id
)
SELECT 
  COALESCE(d.user_id, w.user_id) AS user_id,
  COALESCE(d.total_deposits, 0) AS deposits,
  COALESCE(w.total_withdrawals, 0) AS withdrawals,
  COALESCE(d.total_deposits, 0) - COALESCE(w.total_withdrawals, 0) AS net_balance
FROM deposits d
FULL OUTER JOIN withdrawals w ON d.user_id = w.user_id;
```

### 3. Advanced Joins

```sql
-- LATERAL JOIN - correlated subquery in FROM clause
SELECT 
  p.*,
  recent.last_updated
FROM packages_apt_postgresql_org p
CROSS JOIN LATERAL (
  SELECT last_updated
  FROM packages_yum_postgresql_org
  WHERE yumdata ->> 'name' = p.aptdata ->> 'name'
  ORDER BY last_updated DESC
  LIMIT 1
) recent;

-- Self-join - Find transactions within 1 hour
SELECT 
  t1.id AS tx1_id,
  t2.id AS tx2_id,
  t1.user_id,
  t1.amount AS amount1,
  t2.amount AS amount2,
  t2.created_at - t1.created_at AS time_diff
FROM transactions t1
INNER JOIN transactions t2 
  ON t1.user_id = t2.user_id 
  AND t1.id < t2.id
  AND t2.created_at - t1.created_at < INTERVAL '1 hour';
```

---

## EXPLAIN and Query Optimization

```sql
-- Basic EXPLAIN
EXPLAIN
SELECT * FROM packages_apt_postgresql_org
WHERE aptdata ->> 'architecture' = 'amd64';

-- EXPLAIN ANALYZE - executes and shows actual timings
EXPLAIN ANALYZE
SELECT * FROM packages_apt_postgresql_org
WHERE aptdata ->> 'architecture' = 'amd64';

-- EXPLAIN with different formats
EXPLAIN (FORMAT JSON)
SELECT * FROM packages_apt_postgresql_org
WHERE aptdata @> '{"architecture": "amd64"}';

EXPLAIN (ANALYZE, BUFFERS, VERBOSE)
SELECT 
  aptdata ->> 'name' AS name,
  aptdata -> 'metadata' ->> 'size' AS size
FROM packages_apt_postgresql_org
WHERE aptdata ->> 'architecture' = 'amd64'
ORDER BY (aptdata -> 'metadata' ->> 'size')::bigint DESC;

-- Reading EXPLAIN output:
/*
Seq Scan - full table scan (slow for large tables)
Index Scan - uses index (fast)
Index Only Scan - data entirely from index (fastest)
Bitmap Index Scan - uses index to find rows, then fetches
Hash Join - builds hash table for join
Merge Join - sorts and merges
Nested Loop - nested iteration (good for small datasets)

Cost: startup cost..total cost
Rows: estimated rows
Width: average row size in bytes
*/

-- Example with index
CREATE INDEX idx_apt_arch ON packages_apt_postgresql_org 
  ((aptdata ->> 'architecture'));

-- Now EXPLAIN shows Index Scan instead of Seq Scan
EXPLAIN ANALYZE
SELECT * FROM packages_apt_postgresql_org
WHERE aptdata ->> 'architecture' = 'amd64';
```

---

## Prepared Statements

```sql
-- Prepare statement (in psql)
PREPARE get_package_by_arch (text) AS
  SELECT id, aptdata ->> 'name' AS name, aptdata ->> 'version' AS version
  FROM packages_apt_postgresql_org
  WHERE aptdata ->> 'architecture' = $1;

-- Execute prepared statement
EXECUTE get_package_by_arch('amd64');
EXECUTE get_package_by_arch('arm64');

-- Deallocate when done
DEALLOCATE get_package_by_arch;

-- With Node.js (using node-postgres)
```

```typescript
// TypeScript example with prepared statements
import { Pool } from 'pg';

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'postgres',
  user: 'postgres',
  password: 'password',
});

// Parameterized query (automatically uses prepared statements)
async function getPackagesByArchitecture(architecture: string) {
  const query = {
    name: 'get-packages-by-arch',
    text: `
      SELECT 
        id,
        aptdata ->> 'name' AS name,
        aptdata ->> 'version' AS version,
        aptdata -> 'metadata' ->> 'size' AS size
      FROM packages_apt_postgresql_org
      WHERE aptdata ->> 'architecture' = $1
      ORDER BY (aptdata -> 'metadata' ->> 'size')::bigint DESC
    `,
    values: [architecture],
  };

  const result = await pool.query(query);
  return result.rows;
}

// Prevents SQL injection
async function safeQuery(userInput: string) {
  // GOOD - parameterized
  await pool.query(
    'SELECT * FROM packages_apt_postgresql_org WHERE aptdata ->> $1 = $2',
    ['architecture', userInput]
  );

  // BAD - vulnerable to SQL injection
  // await pool.query(`SELECT * FROM packages_apt_postgresql_org WHERE aptdata ->> 'architecture' = '${userInput}'`);
}
```

---

## Partitioning

```sql
-- Range Partitioning by date
CREATE TABLE transactions_partitioned (
  id BIGSERIAL,
  user_id VARCHAR(50),
  amount DECIMAL(10, 2),
  type VARCHAR(20),
  created_at TIMESTAMP NOT NULL,
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

-- Create partitions
CREATE TABLE transactions_2024_01 PARTITION OF transactions_partitioned
  FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

CREATE TABLE transactions_2024_02 PARTITION OF transactions_partitioned
  FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');

CREATE TABLE transactions_2024_03 PARTITION OF transactions_partitioned
  FOR VALUES FROM ('2024-03-01') TO ('2024-04-01');

-- Insert data (automatically goes to correct partition)
INSERT INTO transactions_partitioned (user_id, amount, type, created_at)
VALUES ('user1', 100, 'deposit', '2024-01-15');

-- Query automatically uses correct partition
SELECT * FROM transactions_partitioned
WHERE created_at BETWEEN '2024-01-01' AND '2024-01-31';

-- List Partitioning
CREATE TABLE packages_partitioned (
  id SERIAL,
  name VARCHAR(100),
  architecture VARCHAR(20),
  data JSONB,
  PRIMARY KEY (id, architecture)
) PARTITION BY LIST (architecture);

CREATE TABLE packages_amd64 PARTITION OF packages_partitioned
  FOR VALUES IN ('amd64', 'x86_64');

CREATE TABLE packages_arm PARTITION OF packages_partitioned
  FOR VALUES IN ('arm64', 'armhf');

-- Hash Partitioning
CREATE TABLE users_partitioned (
  id BIGSERIAL,
  user_id VARCHAR(50) PRIMARY KEY,
  email VARCHAR(100),
  data JSONB
) PARTITION BY HASH (user_id);

CREATE TABLE users_part_0 PARTITION OF users_partitioned
  FOR VALUES WITH (MODULUS 4, REMAINDER 0);

CREATE TABLE users_part_1 PARTITION OF users_partitioned
  FOR VALUES WITH (MODULUS 4, REMAINDER 1);

CREATE TABLE users_part_2 PARTITION OF users_partitioned
  FOR VALUES WITH (MODULUS 4, REMAINDER 2);

CREATE TABLE users_part_3 PARTITION OF users_partitioned
  FOR VALUES WITH (MODULUS 4, REMAINDER 3);
```

---

## Full-Text Search

```sql
-- Add tsvector column for full-text search
ALTER TABLE packages_apt_postgresql_org
ADD COLUMN search_vector tsvector;

-- Update search vector
UPDATE packages_apt_postgresql_org
SET search_vector = to_tsvector('english', 
  COALESCE(aptdata ->> 'name', '') || ' ' ||
  COALESCE(aptdata ->> 'version', '') || ' ' ||
  COALESCE(aptdata -> 'metadata' ->> 'maintainer', '')
);

-- Create GIN index for full-text search
CREATE INDEX idx_search_vector ON packages_apt_postgresql_org USING GIN (search_vector);

-- Full-text search queries
SELECT id, aptdata ->> 'name' AS name
FROM packages_apt_postgresql_org
WHERE search_vector @@ to_tsquery('english', 'postgresql & 15');

-- Ranking results
SELECT 
  id,
  aptdata ->> 'name' AS name,
  ts_rank(search_vector, query) AS rank
FROM packages_apt_postgresql_org,
     to_tsquery('english', 'postgresql') AS query
WHERE search_vector @@ query
ORDER BY rank DESC;

-- Highlighting matches
SELECT 
  id,
  ts_headline('english', aptdata ->> 'name', to_tsquery('postgresql')) AS highlighted
FROM packages_apt_postgresql_org
WHERE search_vector @@ to_tsquery('postgresql');
```

---

## Transactions and Locking

```sql
-- Pessimistic locking - FOR UPDATE
BEGIN;
SELECT balance FROM accounts WHERE user_id = 'user1' FOR UPDATE;
-- Other transactions will wait until this commits
UPDATE accounts SET balance = balance - 100 WHERE user_id = 'user1';
COMMIT;

-- FOR UPDATE SKIP LOCKED - Don't wait, skip locked rows
SELECT * FROM transactions
WHERE status = 'pending'
LIMIT 10
FOR UPDATE SKIP LOCKED;

-- FOR SHARE - allows other reads but blocks writes
BEGIN;
SELECT * FROM accounts WHERE user_id = 'user1' FOR SHARE;
-- Other SELECT FOR SHARE will succeed
-- Other UPDATE will wait
COMMIT;

-- Advisory locks - application-level locks
SELECT pg_advisory_lock(12345);
-- Do some work
SELECT pg_advisory_unlock(12345);

-- Try lock without waiting
SELECT pg_try_advisory_lock(12345);

-- Real-world example: Process queue items
CREATE OR REPLACE FUNCTION process_next_transaction()
RETURNS TABLE(transaction_id BIGINT, user_id VARCHAR, amount DECIMAL) AS $$
BEGIN
  RETURN QUERY
  SELECT id, user_id, amount
  FROM transactions
  WHERE status = 'pending'
  ORDER BY created_at
  LIMIT 1
  FOR UPDATE SKIP LOCKED;
END;
$$ LANGUAGE plpgsql;
```

---

## Performance Monitoring

```sql
-- View active queries
SELECT 
  pid,
  usename,
  application_name,
  client_addr,
  query_start,
  state,
  query
FROM pg_stat_activity
WHERE state != 'idle'
ORDER BY query_start;

-- Kill long-running query
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE pid = 12345;

-- Table statistics
SELECT 
  schemaname,
  tablename,
  n_live_tup AS live_rows,
  n_dead_tup AS dead_rows,
  last_vacuum,
  last_autovacuum
FROM pg_stat_user_tables;

-- Index usage
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_scan AS index_scans,
  idx_tup_read AS tuples_read,
  idx_tup_fetch AS tuples_fetched
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Find unused indexes
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_scan
FROM pg_stat_user_indexes
WHERE idx_scan = 0
AND indexname NOT LIKE '%_pkey';

-- Cache hit ratio (should be > 99%)
SELECT 
  sum(heap_blks_read) AS heap_read,
  sum(heap_blks_hit) AS heap_hit,
  sum(heap_blks_hit) / (sum(heap_blks_hit) + sum(heap_blks_read)) AS ratio
FROM pg_statio_user_tables;

-- Database size
SELECT 
  pg_database.datname,
  pg_size_pretty(pg_database_size(pg_database.datname)) AS size
FROM pg_database
ORDER BY pg_database_size(pg_database.datname) DESC;

-- Table sizes
SELECT 
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

---

## Interview Questions

### Conceptual

1. **Q: Explain MVCC (Multi-Version Concurrency Control) in PostgreSQL.**
   - A: PostgreSQL uses MVCC to handle concurrent transactions. Each transaction sees a snapshot of data as it existed at the start of the transaction. Updates create new row versions instead of overwriting. This allows readers and writers to not block each other.

2. **Q: What's the difference between DELETE and TRUNCATE?**
   - A: DELETE removes rows one by one, fires triggers, can be rolled back, and leaves dead tuples requiring VACUUM. TRUNCATE drops and recreates table, is faster, doesn't fire triggers, and immediately frees disk space. TRUNCATE can't be used with foreign key references.

3. **Q: When should you use JSONB vs separate columns?**
   - A: Use JSONB for flexible/variable schema, semi-structured data, or rapid prototyping. Use columns for fixed schema, better query performance on frequently accessed fields, foreign keys, and strict data validation.

### Practical

4. **Q: How would you implement a leaderboard with millions of users?**
   ```sql
   -- Use composite index and window functions
   CREATE INDEX idx_leaderboard ON users (score DESC, user_id);
   
   SELECT user_id, score, 
     RANK() OVER (ORDER BY score DESC) as rank
   FROM users
   WHERE user_id = 'target_user'
   OR score >= (SELECT score FROM users WHERE user_id = 'target_user')
   ORDER BY score DESC LIMIT 10;
   ```

5. **Q: Design a transaction system ensuring no overdrafts with high concurrency.**
   ```sql
   BEGIN;
   SELECT balance FROM accounts 
   WHERE user_id = 'user1' FOR UPDATE;
   
   -- Check balance in application code
   IF balance >= withdrawal_amount THEN
     UPDATE accounts 
     SET balance = balance - withdrawal_amount 
     WHERE user_id = 'user1';
     COMMIT;
   ELSE
     ROLLBACK;
   ```

---

## Best Practices for Financial Systems

1. ✅ **Always use transactions** for financial operations
2. ✅ **Use SERIALIZABLE isolation** for critical transactions
3. ✅ **Index foreign keys** and frequently queried columns
4. ✅ **Use EXPLAIN ANALYZE** regularly to optimize queries
5. ✅ **Implement connection pooling** (pgBouncer or application-level)
6. ✅ **Use prepared statements** to prevent SQL injection
7. ✅ **Partition large tables** for better performance
8. ✅ **Monitor query performance** and slow query logs
9. ✅ **Regular VACUUM and ANALYZE** for maintenance
10. ✅ **Use CHECK constraints** for data validation

---

**Next:** [Redis Caching Strategies](./05-redis.md)
