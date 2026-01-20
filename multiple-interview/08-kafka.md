# Apache Kafka

## Overview

Apache Kafka is a distributed event streaming platform designed for high-throughput, fault-tolerant, real-time data pipelines. Perfect for financial systems requiring event sourcing, audit logs, and real-time analytics.

---

## Core Concepts

### 1. Architecture Components

```
Producers -> Topics (Partitions) -> Consumer Groups -> Consumers

- Topic: Category/feed name to which records are published
- Partition: Ordered, immutable sequence of records
- Producer: Publishes records to topics
- Consumer: Subscribes to topics and processes records
- Consumer Group: Group of consumers sharing workload
- Broker: Kafka server storing data
- Zookeeper/KRaft: Cluster coordination
```

### 2. Basic Producer

```typescript
import { Kafka, Producer, ProducerRecord } from "kafkajs";

// Initialize Kafka client
const kafka = new Kafka({
  clientId: "transaction-service",
  brokers: ["localhost:9092"],
  retry: {
    retries: 5,
    initialRetryTime: 300,
    maxRetryTime: 30000,
  },
});

const producer: Producer = kafka.producer({
  allowAutoTopicCreation: false,
  transactionalId: "transaction-producer-1", // For exactly-once semantics
  maxInFlightRequests: 5,
  idempotent: true, // Prevents duplicate messages
});

await producer.connect();

// Simple message
async function publishTransaction(transaction: any): Promise<void> {
  await producer.send({
    topic: "transactions",
    messages: [
      {
        key: transaction.userId, // Ensures same user goes to same partition
        value: JSON.stringify(transaction),
        headers: {
          "correlation-id": transaction.id,
          timestamp: Date.now().toString(),
        },
      },
    ],
  });
}

// Batch messages for better throughput
async function publishBatch(transactions: any[]): Promise<void> {
  const messages = transactions.map((tx) => ({
    key: tx.userId,
    value: JSON.stringify(tx),
    headers: {
      "correlation-id": tx.id,
      timestamp: Date.now().toString(),
    },
  }));

  await producer.send({
    topic: "transactions",
    messages,
    compression: "gzip", // Reduce network bandwidth
  });
}

// Transactional producer (exactly-once semantics)
async function publishTransactional(transactions: any[]): Promise<void> {
  const transaction = await producer.transaction();

  try {
    // Send messages
    for (const tx of transactions) {
      await transaction.send({
        topic: "transactions",
        messages: [
          {
            key: tx.userId,
            value: JSON.stringify(tx),
          },
        ],
      });
    }

    // Commit transaction
    await transaction.commit();
  } catch (error) {
    // Abort transaction
    await transaction.abort();
    throw error;
  }
}

// Disconnect
await producer.disconnect();
```

### 3. Producer with Partitioning Strategy

```typescript
class TransactionProducer {
  private producer: Producer;

  constructor(private kafka: Kafka) {
    this.producer = kafka.producer({
      idempotent: true,
      // Custom partitioner
      createPartitioner: () => {
        return ({ topic, partitionMetadata, message }) => {
          const key = message.key?.toString();

          if (!key) {
            // Random partition if no key
            return Math.floor(Math.random() * partitionMetadata.length);
          }

          // Hash-based partitioning
          const hash = this.hashCode(key);
          return Math.abs(hash) % partitionMetadata.length;
        };
      },
    });
  }

  private hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash;
  }

  async connect(): Promise<void> {
    await this.producer.connect();
  }

  async publishTransaction(transaction: any): Promise<void> {
    const message = {
      key: transaction.userId,
      value: JSON.stringify(transaction),
      partition: this.getPartitionForTransaction(transaction),
      headers: {
        type: transaction.type,
        timestamp: Date.now().toString(),
      },
    };

    await this.producer.send({
      topic: "transactions",
      messages: [message],
    });
  }

  private getPartitionForTransaction(transaction: any): number | undefined {
    // VIP users always go to partition 0 for priority processing
    if (transaction.userType === "vip") {
      return 0;
    }
    // Let Kafka's partitioner handle others
    return undefined;
  }

  async disconnect(): Promise<void> {
    await this.producer.disconnect();
  }
}
```

---

## Consumer Patterns

### 1. Basic Consumer

```typescript
import { Kafka, Consumer, EachMessagePayload } from "kafkajs";

const consumer: Consumer = kafka.consumer({
  groupId: "transaction-processors",
  sessionTimeout: 30000,
  heartbeatInterval: 3000,
  maxWaitTimeInMs: 5000,
  retry: {
    retries: 5,
  },
});

await consumer.connect();

// Subscribe to topic
await consumer.subscribe({
  topic: "transactions",
  fromBeginning: false, // Start from latest messages
});

// Process messages
await consumer.run({
  eachMessage: async ({ topic, partition, message }: EachMessagePayload) => {
    const transaction = JSON.parse(message.value!.toString());

    console.log({
      partition,
      offset: message.offset,
      key: message.key?.toString(),
      value: transaction,
      headers: message.headers,
    });

    try {
      await processTransaction(transaction);
      // Auto-commit happens after successful processing
    } catch (error) {
      console.error("Processing failed:", error);
      // Throw to trigger retry or skip based on configuration
      throw error;
    }
  },
});

async function processTransaction(transaction: any): Promise<void> {
  // Process transaction
  console.log(`Processing transaction ${transaction.id}`);
  await new Promise((resolve) => setTimeout(resolve, 100));
}

// Graceful shutdown
process.on("SIGTERM", async () => {
  await consumer.disconnect();
  process.exit(0);
});
```

### 2. Consumer with Manual Commit

```typescript
class TransactionConsumer {
  private consumer: Consumer;

  constructor(private kafka: Kafka) {
    this.consumer = kafka.consumer({
      groupId: "transaction-processors",
      maxWaitTimeInMs: 5000,
      minBytes: 1,
      maxBytes: 1048576, // 1MB
    });
  }

  async connect(): Promise<void> {
    await this.consumer.connect();
    await this.consumer.subscribe({
      topic: "transactions",
      fromBeginning: false,
    });
  }

  async start(): Promise<void> {
    await this.consumer.run({
      autoCommit: false, // Manual commit control
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const transaction = JSON.parse(message.value!.toString());

          // Process transaction
          await this.processTransaction(transaction);

          // Manual commit after successful processing
          await this.consumer.commitOffsets([
            {
              topic,
              partition,
              offset: (parseInt(message.offset) + 1).toString(),
            },
          ]);

          console.log(`Committed offset ${message.offset}`);
        } catch (error) {
          console.error("Processing failed:", error);
          // Don't commit - will retry on restart

          // Optionally seek to retry
          // await this.consumer.seek({ topic, partition, offset: message.offset });
        }
      },
    });
  }

  private async processTransaction(transaction: any): Promise<void> {
    // Validate transaction
    if (!transaction.userId || !transaction.amount) {
      throw new Error("Invalid transaction");
    }

    // Process with retry logic
    let retries = 3;
    while (retries > 0) {
      try {
        // Update database
        await this.updateDatabase(transaction);

        // Send notification
        await this.sendNotification(transaction);

        break; // Success
      } catch (error) {
        retries--;
        if (retries === 0) throw error;

        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }

  private async updateDatabase(transaction: any): Promise<void> {
    // Database update logic
  }

  private async sendNotification(transaction: any): Promise<void> {
    // Notification logic
  }

  async disconnect(): Promise<void> {
    await this.consumer.disconnect();
  }
}
```

### 3. Batch Processing Consumer

```typescript
class BatchTransactionConsumer {
  private consumer: Consumer;

  async start(): Promise<void> {
    await this.consumer.run({
      eachBatch: async ({
        batch,
        resolveOffset,
        heartbeat,
        isRunning,
        isStale,
      }) => {
        console.log(`Processing batch of ${batch.messages.length} messages`);

        for (const message of batch.messages) {
          if (!isRunning() || isStale()) break;

          const transaction = JSON.parse(message.value!.toString());

          try {
            await this.processTransaction(transaction);

            // Resolve offset after each message
            resolveOffset(message.offset);

            // Send heartbeat periodically
            await heartbeat();
          } catch (error) {
            console.error("Failed to process:", error);
            // Skip this message and continue
            resolveOffset(message.offset);
          }
        }
      },
    });
  }

  private async processTransaction(transaction: any): Promise<void> {
    // Processing logic
  }
}
```

---

## Advanced Patterns

### 1. Event Sourcing

```typescript
interface Event {
  eventId: string;
  eventType: string;
  aggregateId: string;
  aggregateType: string;
  data: any;
  metadata: {
    userId: string;
    timestamp: number;
    correlationId?: string;
  };
}

class EventStore {
  private producer: Producer;

  constructor(private kafka: Kafka) {
    this.producer = kafka.producer({ idempotent: true });
  }

  async connect(): Promise<void> {
    await this.producer.connect();
  }

  async appendEvent(event: Event): Promise<void> {
    await this.producer.send({
      topic: `events.${event.aggregateType}`,
      messages: [
        {
          key: event.aggregateId, // Ensures ordering per aggregate
          value: JSON.stringify(event),
          headers: {
            "event-type": event.eventType,
            "event-id": event.eventId,
            timestamp: event.metadata.timestamp.toString(),
          },
        },
      ],
    });
  }

  async getEvents(aggregateId: string): Promise<Event[]> {
    // Use Kafka consumer to replay events
    const consumer = this.kafka.consumer({ groupId: `replay-${aggregateId}` });
    const events: Event[] = [];

    await consumer.connect();
    await consumer.subscribe({ topic: "events.account", fromBeginning: true });

    return new Promise((resolve) => {
      consumer
        .run({
          eachMessage: async ({ message }) => {
            const event = JSON.parse(message.value!.toString());
            if (event.aggregateId === aggregateId) {
              events.push(event);
            }
          },
        })
        .then(() => {
          consumer.disconnect();
          resolve(events);
        });
    });
  }
}

// Usage: Account aggregate
class Account {
  private events: Event[] = [];
  private balance: number = 0;

  constructor(private id: string) {}

  deposit(amount: number, userId: string): void {
    const event: Event = {
      eventId: this.generateId(),
      eventType: "AccountDeposited",
      aggregateId: this.id,
      aggregateType: "Account",
      data: { amount },
      metadata: {
        userId,
        timestamp: Date.now(),
      },
    };

    this.apply(event);
    this.events.push(event);
  }

  withdraw(amount: number, userId: string): void {
    if (this.balance < amount) {
      throw new Error("Insufficient funds");
    }

    const event: Event = {
      eventId: this.generateId(),
      eventType: "AccountWithdrawn",
      aggregateId: this.id,
      aggregateType: "Account",
      data: { amount },
      metadata: {
        userId,
        timestamp: Date.now(),
      },
    };

    this.apply(event);
    this.events.push(event);
  }

  private apply(event: Event): void {
    switch (event.eventType) {
      case "AccountDeposited":
        this.balance += event.data.amount;
        break;
      case "AccountWithdrawn":
        this.balance -= event.data.amount;
        break;
    }
  }

  getUncommittedEvents(): Event[] {
    return this.events;
  }

  getBalance(): number {
    return this.balance;
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Repository
class AccountRepository {
  constructor(private eventStore: EventStore) {}

  async save(account: Account): Promise<void> {
    const events = account.getUncommittedEvents();

    for (const event of events) {
      await this.eventStore.appendEvent(event);
    }
  }

  async getById(accountId: string): Promise<Account> {
    const events = await this.eventStore.getEvents(accountId);
    const account = new Account(accountId);

    // Replay events to rebuild state
    events.forEach((event) => {
      // Apply event logic
    });

    return account;
  }
}
```

### 2. CQRS with Kafka

```typescript
// Command side - write model
class TransactionCommandHandler {
  private producer: Producer;

  async handleDepositCommand(command: any): Promise<void> {
    // Validate command
    if (command.amount <= 0) {
      throw new Error("Invalid amount");
    }

    // Create event
    const event = {
      eventType: "TransactionCreated",
      data: {
        transactionId: this.generateId(),
        userId: command.userId,
        amount: command.amount,
        type: "deposit",
        timestamp: Date.now(),
      },
    };

    // Publish event
    await this.producer.send({
      topic: "transaction.events",
      messages: [
        {
          key: command.userId,
          value: JSON.stringify(event),
        },
      ],
    });
  }

  private generateId(): string {
    return `tx-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Query side - read model
class TransactionQueryHandler {
  private consumer: Consumer;
  private readModel = new Map<string, any[]>();

  async initialize(): Promise<void> {
    await this.consumer.connect();
    await this.consumer.subscribe({
      topic: "transaction.events",
      fromBeginning: true,
    });

    await this.consumer.run({
      eachMessage: async ({ message }) => {
        const event = JSON.parse(message.value!.toString());
        this.updateReadModel(event);
      },
    });
  }

  private updateReadModel(event: any): void {
    const userId = event.data.userId;

    if (!this.readModel.has(userId)) {
      this.readModel.set(userId, []);
    }

    this.readModel.get(userId)!.push(event.data);
  }

  getUserTransactions(userId: string): any[] {
    return this.readModel.get(userId) || [];
  }

  getUserBalance(userId: string): number {
    const transactions = this.getUserTransactions(userId);

    return transactions.reduce((balance, tx) => {
      if (tx.type === "deposit" || tx.type === "win") {
        return balance + tx.amount;
      } else {
        return balance - tx.amount;
      }
    }, 0);
  }
}
```

### 3. Saga Pattern with Kafka

```typescript
class TransferSagaOrchestrator {
  private producer: Producer;
  private consumer: Consumer;
  private sagas = new Map<string, any>();

  async startTransfer(
    fromUser: string,
    toUser: string,
    amount: number
  ): Promise<string> {
    const sagaId = this.generateId();

    const saga = {
      id: sagaId,
      fromUser,
      toUser,
      amount,
      status: "started",
      steps: [],
    };

    this.sagas.set(sagaId, saga);

    // Step 1: Debit source account
    await this.producer.send({
      topic: "saga.commands",
      messages: [
        {
          key: sagaId,
          value: JSON.stringify({
            sagaId,
            command: "DebitAccount",
            data: { userId: fromUser, amount },
          }),
        },
      ],
    });

    return sagaId;
  }

  async handleEvent(event: any): Promise<void> {
    const saga = this.sagas.get(event.sagaId);
    if (!saga) return;

    saga.steps.push(event);

    if (event.eventType === "AccountDebited") {
      // Step 2: Credit destination account
      await this.producer.send({
        topic: "saga.commands",
        messages: [
          {
            key: event.sagaId,
            value: JSON.stringify({
              sagaId: event.sagaId,
              command: "CreditAccount",
              data: { userId: saga.toUser, amount: saga.amount },
            }),
          },
        ],
      });
    } else if (event.eventType === "AccountCredited") {
      // Success - saga complete
      saga.status = "completed";
      console.log(`Saga ${saga.id} completed successfully`);
    } else if (
      event.eventType === "DebitFailed" ||
      event.eventType === "CreditFailed"
    ) {
      // Failure - start compensation
      await this.compensate(saga);
    }
  }

  private async compensate(saga: any): Promise<void> {
    console.log(`Starting compensation for saga ${saga.id}`);
    saga.status = "compensating";

    // Reverse completed steps
    for (const step of saga.steps.reverse()) {
      if (step.eventType === "AccountDebited") {
        await this.producer.send({
          topic: "saga.commands",
          messages: [
            {
              key: saga.id,
              value: JSON.stringify({
                sagaId: saga.id,
                command: "CreditAccount", // Reverse debit
                data: { userId: saga.fromUser, amount: saga.amount },
              }),
            },
          ],
        });
      }
    }

    saga.status = "failed";
  }

  private generateId(): string {
    return `saga-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
```

---

## Performance Optimization

### 1. Producer Optimization

```typescript
const optimizedProducer = kafka.producer({
  // Compression reduces network bandwidth
  compression: "gzip", // or 'snappy', 'lz4'

  // Batch settings
  batch: {
    size: 16384, // 16KB - batch size in bytes
    maxMessages: 100, // Maximum messages per batch
  },

  // Linger time - wait to collect more messages
  linger: 10, // Wait 10ms before sending

  // Idempotence prevents duplicates
  idempotent: true,

  // In-flight requests
  maxInFlightRequests: 5,

  // Request timeout
  requestTimeout: 30000,

  // Retry configuration
  retry: {
    maxRetryTime: 30000,
    initialRetryTime: 300,
    retries: 5,
    multiplier: 2,
  },
});
```

### 2. Consumer Optimization

```typescript
const optimizedConsumer = kafka.consumer({
  groupId: "high-throughput-processors",

  // Fetch settings
  minBytes: 1024, // Wait for at least 1KB
  maxBytes: 10485760, // Maximum 10MB per fetch
  maxWaitTimeInMs: 5000, // Wait up to 5s for minBytes

  // Partition assignment
  sessionTimeout: 30000,
  rebalanceTimeout: 60000,
  heartbeatInterval: 3000,

  // Commit settings
  maxInFlightRequests: 5,

  // Partition fetching
  rackId: "rack-1", // Fetch from local rack if available
});

await optimizedConsumer.run({
  autoCommit: true,
  autoCommitInterval: 5000, // Commit every 5 seconds
  autoCommitThreshold: 100, // Or every 100 messages

  partitionsConsumedConcurrently: 3, // Process 3 partitions in parallel

  eachMessage: async ({ message }) => {
    // Process message
  },
});
```

---

## Interview Questions

### Conceptual

1. **Q: What's the difference between Kafka and RabbitMQ?**

   - A: Kafka is a distributed log (pull model), optimized for high throughput and replay, partitioned topics, consumers track offsets. RabbitMQ is a message broker (push model), complex routing, message acknowledgment, queues. Kafka for event streams, RabbitMQ for task queues.

2. **Q: How does Kafka ensure message ordering?**

   - A: Messages in same partition are ordered. Use message keys to route related messages to same partition. Single partition = total order, multiple partitions = order within partition.

3. **Q: Explain Kafka's replication and ISR.**
   - A: Each partition has leader and followers (replicas). ISR (In-Sync Replicas) are followers caught up with leader. Producer waits for acks from ISR before considering write successful. If leader fails, new leader elected from ISR.

### Practical

4. **Q: Design a transaction processing system handling 100K transactions/sec.**

   - Multiple partitions for parallelism
   - Idempotent producer to prevent duplicates
   - Consumer groups for horizontal scaling
   - Batch processing for throughput
   - Compression to reduce network
   - Separate topics for different priorities

5. **Q: How would you implement exactly-once semantics?**
   - Enable idempotent producer
   - Use transactional producer for atomic writes
   - Consumer reads committed messages only
   - Use transactional.id for producer recovery
   - Store offsets with application state atomically

---

## Best Practices

1. ✅ **Use appropriate partition count** (scale with consumers)
2. ✅ **Enable compression** for network efficiency
3. ✅ **Set appropriate retention** (time and size based)
4. ✅ **Monitor consumer lag** continuously
5. ✅ **Use message keys** for ordering guarantees
6. ✅ **Implement idempotent consumers** for safety
7. ✅ **Batch messages** for better throughput
8. ✅ **Use schema registry** (Avro) for compatibility
9. ✅ **Separate topics by SLA** (critical vs non-critical)
10. ✅ **Plan partition strategy** carefully (can't easily change)

---

**Next:** [Message Queue Comparison](./09-mq-comparison.md)
