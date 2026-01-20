# Message Queue Comparison

## RabbitMQ vs Kafka - Detailed Comparison

| Feature               | RabbitMQ                                 | Kafka                                |
| --------------------- | ---------------------------------------- | ------------------------------------ |
| **Type**              | Message Broker                           | Distributed Event Log                |
| **Model**             | Push (broker pushes to consumers)        | Pull (consumers pull from broker)    |
| **Message Retention** | Deleted after consumption                | Retained based on policy (time/size) |
| **Message Ordering**  | Per queue (FIFO)                         | Per partition                        |
| **Performance**       | ~20K-50K msgs/sec                        | ~100K-1M+ msgs/sec                   |
| **Latency**           | Lower (~1ms)                             | Higher (~10ms)                       |
| **Routing**           | Complex (direct, topic, fanout, headers) | Simple (topic/partition)             |
| **Message Replay**    | Not supported                            | Full replay capability               |
| **Use Cases**         | Task queues, RPC, routing                | Event streaming, logs, analytics     |
| **Protocol**          | AMQP, MQTT, STOMP                        | Custom binary protocol               |
| **Consumer Groups**   | Competing consumers pattern              | Native support                       |
| **Scalability**       | Vertical (limited horizontal)            | Horizontal (highly scalable)         |
| **Persistence**       | Optional (per message/queue)             | Always persistent                    |
| **Acknowledgment**    | Message-level acks                       | Offset-based commits                 |

---

## When to Use RabbitMQ

### ✅ Ideal Scenarios

1. **Task Queues with Complex Routing**

   ```typescript
   // Job processing with priority and routing
   await channel.assertExchange("jobs", "topic", { durable: true });
   await channel.assertQueue("high-priority-jobs", {
     durable: true,
     arguments: { "x-max-priority": 10 },
   });
   await channel.bindQueue("high-priority-jobs", "jobs", "job.*.high");
   ```

2. **Request-Reply Pattern (RPC)**

   - Synchronous operations
   - Direct responses needed
   - Lower latency requirements

3. **Per-Message Acknowledgment**

   - Critical that each message is processed once
   - Need to requeue failed messages
   - Fine-grained control over message lifecycle

4. **Small to Medium Message Volumes**
   - < 100K messages/second
   - Complex routing logic
   - Multiple protocols needed

### Example: Payment Processing

```typescript
// RabbitMQ excels here due to complex routing and RPC needs
class PaymentProcessor {
  async processPayment(payment: any): Promise<any> {
    // 1. Route to appropriate processor based on payment method
    const exchange = "payments";
    const routingKey = `payment.${payment.method}.${
      payment.amount > 10000 ? "high" : "normal"
    }`;

    // 2. Use RPC for synchronous response
    const result = await this.rpcClient.call(routingKey, payment);

    // 3. Route notifications
    await this.channel.publish(
      "notifications.fanout",
      "",
      Buffer.from(JSON.stringify({ type: "payment", status: result.status }))
    );

    return result;
  }
}
```

---

## When to Use Kafka

### ✅ Ideal Scenarios

1. **Event Streaming / Event Sourcing**

   ```typescript
   // Events need to be retained and replayed
   await producer.send({
     topic: "account.events",
     messages: [
       {
         key: accountId,
         value: JSON.stringify({
           eventType: "AccountCreated",
           data: { accountId, balance: 0 },
           timestamp: Date.now(),
         }),
       },
     ],
   });

   // Replay events to rebuild state
   await consumer.subscribe({ topic: "account.events", fromBeginning: true });
   ```

2. **High-Throughput Data Pipelines**

   - Processing millions of messages/sec
   - Real-time analytics
   - Log aggregation
   - IoT data streams

3. **Event Replay and Reprocessing**

   - Need to reprocess historical data
   - Multiple consumers with different read positions
   - Audit trail requirements

4. **CQRS Pattern**
   - Separate read and write models
   - Event-driven architecture
   - Eventual consistency acceptable

### Example: Transaction Analytics

```typescript
// Kafka excels here due to high throughput and replay capability
class TransactionAnalytics {
  async streamTransactions(): Promise<void> {
    // Producers write all transactions
    await producer.send({
      topic: "transactions",
      messages: [{ key: userId, value: JSON.stringify(transaction) }],
    });

    // Consumer 1: Real-time fraud detection
    const fraudConsumer = kafka.consumer({ groupId: "fraud-detection" });
    await fraudConsumer.subscribe({ topic: "transactions" });

    // Consumer 2: Analytics aggregation
    const analyticsConsumer = kafka.consumer({ groupId: "analytics" });
    await analyticsConsumer.subscribe({ topic: "transactions" });

    // Consumer 3: Daily reports (reprocesses from beginning each day)
    const reportConsumer = kafka.consumer({ groupId: "daily-reports" });
    await reportConsumer.subscribe({
      topic: "transactions",
      fromBeginning: true,
    });
  }
}
```

---

## Hybrid Approach

Many systems use both based on specific needs:

```typescript
class HybridMessagingSystem {
  private rabbitmq: RabbitMQClient;
  private kafka: KafkaClient;

  // Use RabbitMQ for task queues and RPC
  async processPayment(payment: any): Promise<any> {
    // Synchronous processing with RPC
    return await this.rabbitmq.rpcCall("payment.processor", payment);
  }

  // Use Kafka for event streaming
  async publishEvent(event: any): Promise<void> {
    // Async event for analytics, audit log, etc.
    await this.kafka.publish("events", event);
  }

  // Example workflow
  async handleTransaction(transaction: any): Promise<void> {
    // 1. Validate with RabbitMQ (needs immediate response)
    const validation = await this.rabbitmq.rpcCall("validator", transaction);

    if (validation.valid) {
      // 2. Process with RabbitMQ (task queue)
      await this.rabbitmq.publish("transactions.process", transaction);

      // 3. Stream event to Kafka (analytics, audit)
      await this.kafka.publish("transaction.events", {
        type: "TransactionCreated",
        data: transaction,
      });
    }
  }
}
```

---

## Performance Characteristics

### RabbitMQ

```typescript
// Optimized for: Low latency, Complex routing
const rabbitMQConfig = {
  throughput: "20K-50K msgs/sec per node",
  latency: "1-5ms",
  persistence: "Optional (per message)",
  ordering: "Per queue (strict FIFO)",
  scalability: "Vertical + limited horizontal",

  bestFor: [
    "RPC calls",
    "Task distribution",
    "Complex routing",
    "Per-message guarantees",
  ],
};

// Bottlenecks
const bottlenecks = {
  diskIO: "Persistent messages slow down throughput",
  routing: "Complex routing adds latency",
  acking: "Per-message acknowledgment overhead",
  mirroring: "Queue mirroring reduces performance",
};
```

### Kafka

```typescript
// Optimized for: High throughput, Event streaming
const kafkaConfig = {
  throughput: "100K-1M+ msgs/sec per broker",
  latency: "5-50ms",
  persistence: "Always (sequential disk writes)",
  ordering: "Per partition",
  scalability: "Massively horizontal",

  bestFor: [
    "Event streaming",
    "Log aggregation",
    "Real-time analytics",
    "Event sourcing",
  ],
};

// Optimization
const optimization = {
  batching: "Automatic batching increases throughput",
  compression: "Reduces network and storage",
  sequentialIO: "Sequential disk writes are fast",
  zeroСору: "Efficient data transfer",
  partitioning: "Parallel processing",
};
```

---

## Decision Matrix for iGaming/Financial Systems

| Requirement                   | RabbitMQ     | Kafka        | Recommendation                     |
| ----------------------------- | ------------ | ------------ | ---------------------------------- |
| **Payment Processing**        | ✅ Excellent | ⚠️ Possible  | RabbitMQ (needs RPC)               |
| **Transaction Audit Log**     | ❌ Poor      | ✅ Excellent | Kafka (replay needed)              |
| **Real-time Fraud Detection** | ⚠️ Possible  | ✅ Excellent | Kafka (high throughput)            |
| **User Notifications**        | ✅ Excellent | ⚠️ Overkill  | RabbitMQ (simple fanout)           |
| **Game Event Stream**         | ❌ Poor      | ✅ Excellent | Kafka (millions of events)         |
| **Withdrawal Queue**          | ✅ Excellent | ⚠️ Possible  | RabbitMQ (needs ordering & acking) |
| **Bonus Calculation**         | ⚠️ Possible  | ✅ Excellent | Kafka (batch processing)           |
| **Customer Support Chat**     | ✅ Excellent | ❌ Poor      | RabbitMQ (low latency)             |
| **Compliance Reporting**      | ❌ Poor      | ✅ Excellent | Kafka (historical data)            |
| **Session Management**        | ✅ Excellent | ❌ Overkill  | RabbitMQ (simple routing)          |

---

## Interview Questions

### Q1: When would you choose RabbitMQ over Kafka?

**A:** Choose RabbitMQ when:

- Need synchronous request-reply (RPC)
- Complex routing logic required
- Lower latency critical (< 5ms)
- Per-message acknowledgment needed
- Message volumes manageable (< 100K/sec)
- Don't need message replay

**Example:** Payment gateway requiring immediate validation response and complex routing to different processors.

### Q2: How would you handle 1M transactions/sec?

**A:** Use Kafka:

- Multiple partitions for parallel processing
- Consumer groups for horizontal scaling
- Batch processing
- Compression (gzip/snappy)
- Separate topics by priority
- Monitor consumer lag

### Q3: Design a system needing both audit logs and task queues

**A:** Hybrid approach:

```typescript
// Task queue: RabbitMQ
await rabbitmq.publish("tasks.process", task);

// Audit log: Kafka
await kafka.send({
  topic: "audit.log",
  messages: [
    {
      key: task.id,
      value: JSON.stringify({
        action: "TaskCreated",
        task: task,
        timestamp: Date.now(),
      }),
    },
  ],
});
```

---

## Migration Considerations

### RabbitMQ → Kafka

**When to migrate:**

- Outgrowing RabbitMQ throughput
- Need event replay capability
- Want event sourcing/CQRS
- Multiple consumers need different read positions

**Challenges:**

- No native RPC support
- Higher latency
- Different operational model
- Consumer offset management

### Kafka → RabbitMQ

**When to migrate:**

- Need lower latency
- Complex routing required
- RPC pattern critical
- Event replay not needed

**Challenges:**

- Reduced throughput
- No replay capability
- Different scaling model
- Queue management overhead

---

## Best Practices

### For RabbitMQ in Financial Systems

1. ✅ Use durable queues and persistent messages
2. ✅ Implement dead letter queues
3. ✅ Set appropriate prefetch counts
4. ✅ Monitor queue depths
5. ✅ Use publisher confirms
6. ✅ Implement idempotent consumers

### For Kafka in Financial Systems

1. ✅ Enable idempotent producers
2. ✅ Use appropriate partition counts
3. ✅ Monitor consumer lag
4. ✅ Set retention policies carefully
5. ✅ Use schema registry (Avro)
6. ✅ Implement exactly-once semantics

---

**Next:** [Domain-Driven Design (DDD)](./10-ddd.md)
