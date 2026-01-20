# Replication Strategies - Deep Dive

## Overview

**Replication** is the process of maintaining multiple copies of data across different nodes. It's essential for:
- **High Availability**: System continues if nodes fail
- **Fault Tolerance**: Data isn't lost if hardware fails
- **Performance**: Serve reads from multiple locations
- **Scalability**: Distribute read load across replicas

## Why Replicate?

### Problem Without Replication
```
Single Database Server:
- Server crashes → All data inaccessible
- High read load → Server overwhelmed
- Geographic distance → High latency for distant users
```

### Solution With Replication
```
Multiple Database Servers:
- One crashes → Others continue serving
- Read load distributed → Better performance
- Replicas in multiple regions → Lower latency
```

## Replication Topologies

### 1. Single-Leader (Primary-Replica / Master-Slave)

**Architecture**:
```
         [Clients]
              |
      +-------+-------+
      |               |
   [Writes]        [Reads]
      |               |
   [Leader]    +------+------+
      |        |      |      |
      +--------+------+------+
      |        |      |      |
  [Replica 1][R2]  [R3]   [R4]
  
  Replication Flow: Leader → Replicas
```

**How It Works**:
```
1. All writes go to the leader
2. Leader applies write to its storage
3. Leader sends change to all replicas (replication log)
4. Replicas apply the change
5. Reads can go to leader or any replica
```

**Detailed Example**:
```
Time  Client Action         Leader          Replica 1       Replica 2
t0    -                     balance=$100    balance=$100    balance=$100
t1    Write: balance=$150   balance=$150    balance=$100    balance=$100
t2    -                     balance=$150    balance=$150    balance=$100
t3    -                     balance=$150    balance=$150    balance=$150
t4    Read from Replica 2   -               -               Returns $150
```

**Replication Methods**:

#### A. Synchronous Replication
```
Write Process:
1. Client sends write to leader
2. Leader writes to its storage
3. Leader sends to ALL replicas
4. Leader WAITS for ALL replicas to acknowledge
5. Leader responds to client

Timeline:
Client → Leader: 1ms
Leader writes: 5ms
Leader → Replica 1: 10ms (wait)
Leader → Replica 2: 10ms (wait)
Leader → Replica 3: 10ms (wait)
Total: 26ms
```

**Pros**:
- Strong consistency (all replicas have same data)
- No data loss if leader fails
- Reads from replicas always current

**Cons**:
- High latency (wait for slowest replica)
- Lower availability (if any replica is down, writes fail)
- Not practical for many replicas or geographic distribution

**Use Cases**:
- Financial transactions
- Critical data that can't be lost
- Systems requiring strong consistency

#### B. Asynchronous Replication
```
Write Process:
1. Client sends write to leader
2. Leader writes to its storage
3. Leader responds to client immediately
4. Leader sends to replicas in background
5. Replicas apply changes when they receive them

Timeline:
Client → Leader: 1ms
Leader writes: 5ms
Leader responds: 6ms (fast!)
Leader → Replicas: happens later
```

**Pros**:
- Low latency (don't wait for replicas)
- High availability (leader doesn't depend on replicas)
- Can have many replicas

**Cons**:
- Replication lag (replicas behind leader)
- Potential data loss if leader fails before replicating
- Reads from replicas might be stale

**Use Cases**:
- Most web applications
- Analytics systems
- Systems where eventual consistency is acceptable

#### C. Semi-Synchronous Replication
```
Write Process:
1. Client sends write to leader
2. Leader writes to its storage
3. Leader waits for ONE replica to acknowledge
4. Leader responds to client
5. Other replicas updated asynchronously

Timeline:
Client → Leader: 1ms
Leader writes: 5ms
Leader → Replica 1: 10ms (wait for this one)
Leader responds: 16ms
Leader → Other replicas: background
```

**Pros**:
- Balance between consistency and performance
- At least one replica has the data (less data loss risk)
- Better latency than full synchronous

**Cons**:
- Still some replication lag on other replicas
- More complex to implement

**Use Cases**:
- MySQL with semi-sync replication
- Systems needing balance between consistency and performance

**AWS Implementation**:
- **RDS Multi-AZ**: Synchronous to standby, asynchronous to read replicas
- **Aurora**: Synchronous within region, asynchronous cross-region
- **DynamoDB**: Synchronous within region (3 replicas)

---

### 2. Multi-Leader (Master-Master)

**Architecture**:
```
    [Clients]
        |
   +----+----+
   |         |
[Leader 1] [Leader 2]
   |    ⇄    |
   |         |
[Replicas] [Replicas]
```

**How It Works**:
```
1. Multiple leaders accept writes
2. Each leader replicates to others
3. Conflicts must be resolved
4. Useful for multi-datacenter setups
```

**Example Scenario**:
```
Datacenter 1 (US):
- Leader 1 accepts writes from US users
- Low latency for US users

Datacenter 2 (EU):
- Leader 2 accepts writes from EU users
- Low latency for EU users

Leaders replicate to each other
```

**Conflict Example**:
```
Time  Leader 1 (US)         Leader 2 (EU)
t0    balance=$100          balance=$100
t1    User A: balance=$150  -
t2    -                     User B: balance=$200
t3    Receives: balance=$200  Receives: balance=$150

CONFLICT! Which value is correct?
```

**Conflict Resolution Strategies**:

#### A. Last Write Wins (LWW)
```
Each write has timestamp
Keep value with latest timestamp

Leader 1: balance=$150 at t=1000
Leader 2: balance=$200 at t=1001

Resolution: balance=$200 (later timestamp)

Problem: Concurrent writes at same timestamp
Solution: Use node ID as tiebreaker
```

#### B. Application-Level Resolution
```
Keep both values, let application decide

balance=$150 (from Leader 1)
balance=$200 (from Leader 2)

Application logic:
- Banking: Flag for manual review
- Shopping cart: Merge both carts
- Document: Show both versions, let user pick
```

#### C. CRDTs (Conflict-Free Replicated Data Types)
```
Data structures designed to merge automatically

Example - Counter CRDT:
Leader 1: increment → [L1:1, L2:0] = 1
Leader 2: increment → [L1:0, L2:1] = 1
Merge: [L1:1, L2:1] = 2 (correct!)

Example - Set CRDT:
Leader 1: add "item1" → {item1}
Leader 2: add "item2" → {item2}
Merge: {item1, item2}
```

**Pros**:
- Low latency (write to nearest leader)
- High availability (multiple leaders)
- Good for multi-datacenter

**Cons**:
- Conflict resolution complexity
- Potential for data inconsistency
- Harder to reason about

**Use Cases**:
- Multi-datacenter deployments
- Collaborative editing (Google Docs)
- Offline-first applications

**AWS Implementation**:
- **DynamoDB Global Tables**: Multi-leader across regions
- **Aurora Global Database**: One primary, multiple secondary regions (not true multi-leader)

---

### 3. Leaderless (Peer-to-Peer)

**Architecture**:
```
    [Clients]
        |
   +----+----+----+
   |    |    |    |
[Node 1][N2][N3][N4]
   |    |    |    |
   +----+----+----+
   (All nodes equal)
```

**How It Works**:
```
1. No designated leader
2. Client writes to multiple nodes (quorum)
3. Client reads from multiple nodes (quorum)
4. Nodes coordinate using consensus
```

**Quorum Reads and Writes**:
```
N = total number of replicas
W = write quorum (nodes that must acknowledge write)
R = read quorum (nodes that must respond to read)

Rule: W + R > N ensures consistency

Example: N=3, W=2, R=2
- Write to 2 out of 3 nodes
- Read from 2 out of 3 nodes
- At least 1 node has latest value
```

**Detailed Example**:
```
System: N=3 nodes, W=2, R=2

Write Operation:
1. Client writes X=5
2. Sends to all 3 nodes
3. Waits for 2 acknowledgments
4. Returns success

Nodes state:
Node 1: X=5 ✓
Node 2: X=5 ✓
Node 3: X=old (didn't respond in time)

Read Operation:
1. Client reads X
2. Sends to all 3 nodes
3. Gets responses from 2 nodes
4. Node 1: X=5, Node 2: X=5
5. Returns X=5 (consistent)

If Node 3 responds:
Node 3: X=old
Client detects inconsistency, triggers read-repair
```

**Read Repair**:
```
During read, if nodes have different values:
1. Identify latest value (using version/timestamp)
2. Write latest value back to outdated nodes
3. Return latest value to client

Example:
Read from 3 nodes:
- Node 1: X=5 (version 2)
- Node 2: X=5 (version 2)
- Node 3: X=3 (version 1)

Action:
- Return X=5 to client
- Write X=5 to Node 3 (repair)
```

**Anti-Entropy**:
```
Background process to sync nodes:
1. Periodically compare data between nodes
2. Identify differences
3. Sync missing or outdated data

Like a "garbage collection" for consistency
```

**Quorum Configurations**:

```
Strict Quorum (W + R > N):
N=3, W=2, R=2 → Strong consistency

Sloppy Quorum (W + R ≤ N):
N=3, W=1, R=1 → High availability, eventual consistency

All Quorum:
N=3, W=3, R=1 → Strong write consistency, fast reads

One Quorum:
N=3, W=1, R=3 → Fast writes, strong read consistency
```

**Pros**:
- No single point of failure
- High availability
- Scales well
- Fault tolerant

**Cons**:
- Complex conflict resolution
- Potential for inconsistency
- Higher latency (wait for quorum)

**Use Cases**:
- Highly available systems (Cassandra, DynamoDB)
- Systems that can tolerate eventual consistency
- Large-scale distributed databases

**AWS Implementation**:
- **DynamoDB**: Leaderless with quorum reads/writes
- **Cassandra on EC2**: Leaderless architecture

---

## Replication Lag

### What Is It?
```
Time difference between:
- Leader applies write
- Replica applies write

Example:
t0: Leader writes X=5
t1: Replica 1 gets X=5 (1 second lag)
t2: Replica 2 gets X=5 (2 seconds lag)
```

### Problems Caused by Replication Lag

#### 1. Reading Your Own Writes
```
Problem:
t0: User writes profile picture
t1: Write goes to leader
t2: User refreshes page
t3: Read goes to replica (hasn't replicated yet)
t4: User sees old picture!

Solution - Read-After-Write Consistency:
- Read from leader for data user just modified
- Use timestamp/version from write
- Sticky sessions (same replica for same user)
```

#### 2. Monotonic Reads
```
Problem:
t0: User reads from Replica 1 → X=5
t1: User reads from Replica 2 → X=3 (more stale!)
t2: User confused (went back in time)

Solution:
- Route user to same replica (sticky sessions)
- Track version, only return if >= last seen version
```

#### 3. Consistent Prefix Reads
```
Problem:
User A: "What's 2+2?" (message 1)
User A: "It's 4!" (message 2)

Replica 1 gets message 2 first
User B reads: "It's 4!" then "What's 2+2?"
(Out of order!)

Solution:
- Causally related writes go to same partition
- Use version vectors to track causality
```

### Measuring Replication Lag
```
Metrics to monitor:
- Replication lag time (seconds behind leader)
- Number of transactions behind
- Replica health status

Typical values:
- Good: < 1 second
- Acceptable: 1-5 seconds
- Problem: > 5 seconds

AWS CloudWatch metrics:
- RDS: ReplicaLag
- DynamoDB: ReplicationLatency
```

---

## Handling Failures

### Leader Failure (Failover)

**Process**:
```
1. Detect leader failure
   - Heartbeat timeout (e.g., 30 seconds no response)
   - Health check fails

2. Choose new leader
   - Replica with most up-to-date data
   - Consensus algorithm (Raft, Paxos)
   - Manual selection

3. Reconfigure system
   - Update DNS/load balancer
   - Point clients to new leader
   - Old leader becomes replica when it recovers

4. Catch up old leader
   - Sync missing data from new leader
   - Join as replica
```

**Challenges**:
```
Split Brain:
- Network partition
- Both nodes think they're leader
- Conflicting writes

Solution:
- Use consensus algorithm
- Require majority vote
- Fencing (prevent old leader from accepting writes)
```

**AWS Implementation**:
- **RDS Multi-AZ**: Automatic failover (60-120 seconds)
- **Aurora**: Fast failover (< 30 seconds)
- **DynamoDB**: Automatic, transparent failover

### Replica Failure

**Process**:
```
1. Detect replica failure
2. Remove from read pool
3. Leader continues operating
4. When replica recovers:
   - Catch up from replication log
   - Rejoin read pool
```

**Less Critical**: System continues operating normally

---

## Replication Strategies Comparison

| Strategy | Consistency | Availability | Latency | Complexity | Use Case |
|----------|------------|--------------|---------|------------|----------|
| **Single-Leader (Sync)** | Strong | Low | High | Low | Financial systems |
| **Single-Leader (Async)** | Eventual | High | Low | Low | Most web apps |
| **Multi-Leader** | Eventual | Very High | Low | High | Multi-datacenter |
| **Leaderless** | Tunable | Very High | Medium | High | Highly available systems |

---

## Interview Tips

### How to Discuss Replication

1. **Start with requirements**:
   ```
   "What consistency guarantees do we need?
   Can we tolerate replication lag?
   How critical is availability?"
   ```

2. **Choose appropriate strategy**:
   ```
   "For this payment system, I'll use single-leader with synchronous
   replication to ensure no data loss and strong consistency."
   ```

3. **Address failure scenarios**:
   ```
   "If the leader fails, we'll promote a replica using Raft consensus.
   The failover takes about 30 seconds, during which writes are unavailable."
   ```

4. **Discuss trade-offs**:
   ```
   "Asynchronous replication gives us low latency and high availability,
   but users might see stale data for a few seconds. For a social media
   feed, this is acceptable."
   ```

5. **Mention monitoring**:
   ```
   "We'll monitor replication lag and alert if it exceeds 5 seconds,
   which might indicate network issues or overloaded replicas."
   ```

---

## Real-World Example: Social Media Application

### Architecture
```
Write Path:
User posts → Leader DB → Async replication → 3 Replicas

Read Path:
User views feed → Load balancer → Any replica

Replication:
- Asynchronous (low latency)
- 3 replicas in same region
- 1 replica in different region (DR)
```

### Handling Scenarios

**Scenario 1: User Posts Photo**
```
1. Write to leader (10ms)
2. Return success to user
3. Replicate to replicas (100ms in background)
4. User refreshes → Read from replica
5. Might not see photo yet (read-after-write issue)

Solution:
- Read from leader for user's own posts
- Or include version in write response, ensure replica has it
```

**Scenario 2: Leader Fails**
```
1. Detect failure (30 seconds)
2. Promote replica with most recent data
3. Update load balancer
4. Total downtime: ~60 seconds
5. Some recent posts might be lost (async replication)

Mitigation:
- Use semi-sync for critical data
- Keep write-ahead log for recovery
```

**Scenario 3: High Read Load**
```
1. Add more read replicas
2. Distribute reads across all replicas
3. Monitor replication lag
4. If lag > 5 seconds, stop routing to that replica
```

---

## Summary

**Key Takeaways**:

1. **Replication is essential** for availability, fault tolerance, and performance

2. **Choose based on requirements**:
   - Need strong consistency? → Synchronous replication
   - Need low latency? → Asynchronous replication
   - Need multi-datacenter? → Multi-leader or leaderless

3. **Trade-offs are inevitable**:
   - Consistency vs Availability vs Latency
   - Pick two (CAP theorem)

4. **Monitor replication lag** and have failover procedures

5. **AWS handles much of this** for you (RDS, DynamoDB, Aurora)

**Common Pattern**:
```
Single-leader with asynchronous replication to read replicas
+ Synchronous replication to one standby (for failover)
+ Monitoring and alerting on replication lag
```
