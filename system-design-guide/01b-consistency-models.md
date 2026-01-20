# Consistency Models - Deep Dive

## Overview

Consistency models define the **contract** between a distributed system and its clients regarding the visibility and ordering of operations. Understanding these models is crucial for designing systems that meet specific requirements.

## The Consistency Spectrum

```
Stronger Consistency ←――――――――――――――――――――――――――→ Weaker Consistency
(More guarantees,          (Fewer guarantees,
 Higher latency,            Lower latency,
 Lower availability)        Higher availability)

Linearizability → Sequential → Causal → Eventual → Weak
```

## Strong Consistency Models

### 1. Linearizability (Strongest)

**Definition**: Operations appear to execute atomically and instantaneously at some point between their invocation and completion. The system behaves as if there's only one copy of the data.

**The Guarantee**:

- Once a write completes, all subsequent reads see that value
- Operations have a total global order
- Real-time ordering is preserved

**Example Timeline**:

```
Client A: Write(X=1) [starts at t1, completes at t2]
Client B: Read(X) [starts at t3 where t3 > t2] → Must return 1

The write "takes effect" at some point between t1 and t2.
Any operation starting after t2 MUST see the new value.
```

**Detailed Scenario**:

```
Time  Client A              Client B              Client C
t0    Write(X=1) starts
t1    Write(X=1) completes
t2                          Read(X) → returns 1
t3                                                Read(X) → returns 1
t4    Write(X=2) starts
t5                          Read(X) → returns 1 (write not done)
t6    Write(X=2) completes
t7                          Read(X) → returns 2
t8                                                Read(X) → returns 2
```

**How to Implement**:

1. **Single Leader with Synchronous Replication**:

   ```
   Write arrives at leader:
   1. Leader assigns global timestamp
   2. Replicates to ALL followers synchronously
   3. Waits for ALL acknowledgments
   4. Returns success to client

   Read request:
   1. Always read from leader (or wait for replication)
   2. Return value with highest timestamp
   ```

2. **Consensus Algorithms** (Paxos, Raft):
   ```
   Every operation goes through consensus:
   1. Propose operation to cluster
   2. Majority must agree on order
   3. Apply operation in agreed order
   4. Return result
   ```

**Cost**:

- High latency (wait for all replicas)
- Lower availability (need majority/all nodes)
- Doesn't scale well geographically

**Use Cases**:

- Banking transactions
- Inventory management
- Distributed locks
- Leader election

**AWS Equivalent**:

- DynamoDB with strongly consistent reads
- RDS with synchronous Multi-AZ replication

---

### 2. Sequential Consistency

**Definition**: All operations appear to execute in some sequential order, and operations from each client appear in the order they were issued. However, real-time ordering is NOT preserved.

**The Guarantee**:

- There exists a total order of all operations
- Each client's operations appear in program order
- Different clients may see operations in different orders (as long as each client's order is preserved)

**Key Difference from Linearizability**: No real-time guarantees

**Example**:

```
Client A: Write(X=1), Write(X=2)
Client B: Write(Y=3), Write(Y=4)

Valid sequential order 1:
Write(X=1) → Write(X=2) → Write(Y=3) → Write(Y=4)

Valid sequential order 2:
Write(Y=3) → Write(X=1) → Write(Y=4) → Write(X=2)

Invalid order (violates client A's program order):
Write(X=2) → Write(X=1) → Write(Y=3) → Write(Y=4)
```

**Real-World Scenario**:

```
Time  Client A              Client B              What B Sees
t0    Write(X=1)
t1                          Read(X) → 0           (hasn't seen write yet)
t2    Write(X=2)
t3                          Read(X) → 1           (sees first write)
t4                          Read(X) → 2           (sees second write)

This is valid! B sees writes in order (1 then 2), but with delay.
```

**How to Implement**:

```
Use logical clocks (Lamport timestamps):
1. Each operation gets a logical timestamp
2. Operations are ordered by timestamp
3. Ties broken by process ID
4. Replicas apply operations in timestamp order
```

**Cost**:

- Lower latency than linearizability
- Still requires coordination
- May see stale data

**Use Cases**:

- Collaborative editing
- Distributed databases with relaxed consistency
- Systems where real-time ordering isn't critical

---

### 3. Causal Consistency

**Definition**: Operations that are causally related are seen in the same order by all processes. Concurrent operations may be seen in different orders.

**The Guarantee**:

- If operation A causally precedes operation B, all processes see A before B
- Concurrent operations can be seen in any order

**Causal Relationships**:

```
A → B means "A causally precedes B" if:
1. A and B are from same client, and A happens before B
2. B reads a value written by A
3. Transitivity: A → B and B → C implies A → C
```

**Example**:

```
Client A: Write(X=1)
Client B: Read(X) → 1, then Write(Y=2)
Client C: Read(Y) → 2, then Read(X) → ?

Causality chain: Write(X=1) → Read(X) → Write(Y=2) → Read(Y)

Client C MUST see X=1 (because Y=2 causally depends on X=1)
```

**Detailed Scenario**:

```
Social Media Post Example:

User A: Posts "I got engaged!" (Post P1)
User B: Sees P1, comments "Congratulations!" (Comment C1)
User C: Views the thread

Causal consistency ensures:
- User C sees P1 before C1 (C1 causally depends on P1)
- User C never sees "Congratulations!" without seeing the engagement post

Concurrent posts (no causal relationship):
User D: Posts "Nice weather today" (Post P2)
User C might see: P1, P2, C1 OR P2, P1, C1 (both valid)
```

**How to Implement**:

```
Use vector clocks:

Each process maintains vector: [P1_count, P2_count, P3_count, ...]

Write operation:
1. Increment own counter
2. Attach vector clock to data
3. Replicate asynchronously

Read operation:
1. Check vector clocks
2. Only return data if all causal dependencies are satisfied
3. Wait for missing dependencies if needed
```

**Example with Vector Clocks**:

```
Process A: [1,0,0] Write(X=1)
Process B: [1,1,0] Read(X=1), Write(Y=2)
Process C: [1,1,1] Read(Y=2), Read(X)

Process C's vector [1,1,1] shows it has seen:
- 1 operation from A
- 1 operation from B
- 1 of its own operations

It knows Y=2 depends on X=1, so it won't show Y without X.
```

**Cost**:

- More complex than eventual consistency
- Vector clocks can grow large
- Need to track causality

**Use Cases**:

- Social media feeds
- Collaborative applications
- Comment threads
- Shopping carts

**AWS Equivalent**:

- DynamoDB Streams (maintains order per partition)
- Some configurations of Cassandra

---

## Weak Consistency Models

### 4. Eventual Consistency

**Definition**: If no new updates are made, eventually all replicas will converge to the same value. No guarantees about when.

**The Guarantee**:

- All replicas will eventually agree
- No guarantees about intermediate states
- Reads may return stale data

**Example Timeline**:

```
Time  Node A    Node B    Node C    What Client Sees
t0    X=1       X=1       X=1
t1    X=2       X=1       X=1       Client reads B → X=1 (stale)
t2    X=2       X=2       X=1       Client reads C → X=1 (stale)
t3    X=2       X=2       X=2       Client reads A → X=2 (current)
t4+   X=2       X=2       X=2       All converged!
```

**Real-World Scenario**:

```
DNS System:
1. Update DNS record: example.com → 1.2.3.4
2. Change propagates to DNS servers worldwide
3. During propagation (hours):
   - Some users resolve to old IP
   - Some users resolve to new IP
4. Eventually, all DNS servers have new IP
```

**How to Implement**:

```
Asynchronous Replication:

Write request:
1. Write to primary node
2. Return success immediately
3. Replicate to other nodes in background
4. No waiting for acknowledgments

Read request:
1. Read from any available node
2. Return whatever value that node has
3. Might be stale, might be current
```

**Conflict Resolution Strategies**:

1. **Last Write Wins (LWW)**:

   ```
   Each write has timestamp
   Keep value with highest timestamp

   Problem: Concurrent writes may be lost
   Node A: Write(X=1) at t=100
   Node B: Write(X=2) at t=100
   Resolution: Pick one arbitrarily (maybe by node ID)
   ```

2. **Version Vectors**:

   ```
   Track version history
   Detect conflicts

   Node A: X=1 [A:1, B:0]
   Node B: X=2 [A:0, B:1]
   Merge: Conflict! [A:1, B:1]

   Application must resolve (keep both, merge, ask user)
   ```

3. **CRDTs (Conflict-free Replicated Data Types)**:

   ```
   Data structures designed to merge automatically

   Example - Counter CRDT:
   Node A: increment → [A:1, B:0]
   Node B: increment → [A:0, B:1]
   Merge: sum all → [A:1, B:1] = 2 (correct!)
   ```

**Cost**:

- Low latency (no waiting)
- High availability
- Risk of conflicts
- Complexity in conflict resolution

**Use Cases**:

- Shopping carts
- Session data
- Caching
- Analytics
- Social media likes/views

**AWS Equivalent**:

- DynamoDB (default eventual consistency)
- S3 (eventual consistency for overwrite/delete)
- CloudFront (CDN caching)

---

### 5. Read-Your-Writes Consistency

**Definition**: A client always sees their own writes. Other clients' writes may not be immediately visible.

**The Guarantee**:

- After you write, you always read your own write
- Other users might see stale data
- Your session is consistent

**Example**:

```
User A:
1. Writes profile picture
2. Refreshes page
3. MUST see new picture

User B:
1. Views User A's profile
2. Might see old picture (eventual consistency for others)
```

**How to Implement**:

```
Approach 1 - Read from Leader:
1. Client writes to leader
2. Same client always reads from leader
3. Other clients can read from replicas

Approach 2 - Session Tokens:
1. Write returns version/timestamp
2. Client includes version in read request
3. Server ensures returned data is at least that version
4. Wait for replication if needed
```

**Use Cases**:

- User profile updates
- User preferences
- Any user-specific data

---

### 6. Monotonic Reads

**Definition**: If a client reads a value, subsequent reads will never return an older value.

**The Guarantee**:

- No going backwards in time
- May see stale data, but won't see "more stale" data

**Example**:

```
Time  Read 1    Read 2    Read 3
      X=5       X=7       X=7 or newer (never X=5)
```

**Problem it solves**:

```
Without monotonic reads:
User reads from Replica A → X=10
User reads from Replica B → X=5 (older!)
User confused: "Did my data disappear?"

With monotonic reads:
User reads from Replica A → X=10
User reads from Replica B → Wait for B to catch up, then return X=10
```

**How to Implement**:

```
Sticky Sessions:
1. Hash user ID to specific replica
2. Always read from same replica
3. Replica's data only moves forward in time

OR

Version Tracking:
1. Client remembers last seen version
2. Includes version in read request
3. Server returns data >= that version
```

**Use Cases**:

- User sessions
- Timeline consistency
- Preventing "time travel" bugs

---

### 7. Monotonic Writes

**Definition**: Writes from a single client are applied in the order they were issued.

**The Guarantee**:

- Your writes are never reordered
- Other clients' writes may interleave

**Example**:

```
Client A: Write(X=1), Write(X=2), Write(X=3)

All replicas will see: X=1 → X=2 → X=3
Never: X=1 → X=3 → X=2
```

**How to Implement**:

```
1. Sequence numbers per client
2. Replicas apply writes in sequence order
3. Buffer out-of-order writes
```

---

## Consistency Model Comparison

| Model                | Guarantees                 | Latency | Availability | Complexity |
| -------------------- | -------------------------- | ------- | ------------ | ---------- |
| **Linearizability**  | Strongest, real-time order | Highest | Lowest       | High       |
| **Sequential**       | Total order, no real-time  | High    | Low          | Medium     |
| **Causal**           | Causal order preserved     | Medium  | Medium       | Medium     |
| **Eventual**         | Eventually converges       | Lowest  | Highest      | Low-Medium |
| **Read-Your-Writes** | See own writes             | Low     | High         | Low        |
| **Monotonic Reads**  | No time travel             | Low     | High         | Low        |

## Choosing the Right Model

### Decision Framework:

```
Is correctness critical? (banking, inventory)
├─ YES → Linearizability or Sequential
└─ NO → Continue

Can you tolerate stale reads?
├─ NO → Causal or Read-Your-Writes
└─ YES → Eventual

Is availability critical?
├─ YES → Eventual with conflict resolution
└─ NO → Stronger consistency acceptable
```

### Hybrid Approach:

```
E-commerce System:
├─ Inventory count → Linearizability (prevent overselling)
├─ Product catalog → Eventual (stale data okay)
├─ User cart → Read-Your-Writes (user sees their changes)
├─ Order history → Monotonic Reads (no time travel)
└─ Product reviews → Eventual (high availability)
```

## Interview Tips

### How to discuss consistency in interviews:

1. **Start with requirements**:

   ```
   "What consistency guarantees does this system need?
   Can users see stale data? What happens if they do?"
   ```

2. **Explain the trade-off**:

   ```
   "I'll use eventual consistency for the news feed because:
   - Availability is more important than perfect consistency
   - Users don't mind seeing slightly old posts
   - We can achieve much lower latency"
   ```

3. **Address edge cases**:

   ```
   "During a network partition, users might see different versions.
   We'll use version vectors to detect conflicts and resolve them by..."
   ```

4. **Mention implementation**:
   ```
   "To achieve linearizability, I'll use a consensus algorithm like Raft
   to ensure all nodes agree on operation order before acknowledging writes."
   ```

## Summary

**Key Takeaway**: Consistency is a spectrum. Choose based on your requirements:

- **Need correctness** → Strong consistency (pay with latency/availability)
- **Need availability** → Weak consistency (pay with complexity/conflicts)
- **Need both** → Hybrid approach (different consistency for different data)

**AWS Services by Consistency**:

- **Strong**: RDS, DynamoDB (strong reads), Aurora
- **Eventual**: S3, DynamoDB (eventual reads), CloudFront
- **Tunable**: DynamoDB, DocumentDB
