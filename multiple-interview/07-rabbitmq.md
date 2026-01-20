# RabbitMQ

## Overview

RabbitMQ is a robust message broker implementing AMQP (Advanced Message Queuing Protocol). It's ideal for reliable message delivery in financial systems where no transaction message can be lost.

---

## Core Concepts

### 1. Architecture Components

```
Producer -> Exchange -> Queue -> Consumer

- Producer: Sends messages
- Exchange: Routes messages to queues
- Queue: Stores messages
- Consumer: Receives messages
- Binding: Links exchange to queue with routing key
```

### 2. Exchange Types

```typescript
import amqp from 'amqplib';

const connection = await amqp.connect('amqp://localhost');
const channel = await connection.createChannel();

// 1. Direct Exchange - exact routing key match
await channel.assertExchange('transactions.direct', 'direct', { durable: true });
await channel.assertQueue('deposits', { durable: true });
await channel.bindQueue('deposits', 'transactions.direct', 'transaction.deposit');

// Publish to direct exchange
channel.publish(
  'transactions.direct',
  'transaction.deposit', // routing key
  Buffer.from(JSON.stringify({ userId: 'user1', amount: 100 }))
);

// 2. Fanout Exchange - broadcasts to all queues
await channel.assertExchange('notifications.fanout', 'fanout', { durable: true });
await channel.assertQueue('email.notifications', { durable: true });
await channel.assertQueue('sms.notifications', { durable: true });
await channel.bindQueue('email.notifications', 'notifications.fanout', '');
await channel.bindQueue('sms.notifications', 'notifications.fanout', '');

// Broadcasts to all bound queues
channel.publish(
  'notifications.fanout',
  '', // routing key ignored
  Buffer.from(JSON.stringify({ message: 'System maintenance' }))
);

// 3. Topic Exchange - pattern matching
await channel.assertExchange('transactions.topic', 'topic', { durable: true });
await channel.assertQueue('all.deposits', { durable: true });
await channel.assertQueue('high.value.transactions', { durable: true });

// * = one word, # = zero or more words
await channel.bindQueue('all.deposits', 'transactions.topic', '*.deposit.*');
await channel.bindQueue('high.value.transactions', 'transactions.topic', '*.*.high');

// Routes to 'all.deposits' queue
channel.publish(
  'transactions.topic',
  'transaction.deposit.low', // matches *.deposit.*
  Buffer.from(JSON.stringify({ amount: 50 }))
);

// 4. Headers Exchange - matches header attributes
await channel.assertExchange('transactions.headers', 'headers', { durable: true });
await channel.assertQueue('vip.transactions', { durable: true });
await channel.bindQueue('vip.transactions', 'transactions.headers', '', {
  'x-match': 'all',
  'user-type': 'vip',
  'priority': 'high'
});

channel.publish(
  'transactions.headers',
  '', // routing key ignored
  Buffer.from(JSON.stringify({ amount: 10000 })),
  {
    headers: {
      'user-type': 'vip',
      'priority': 'high'
    }
  }
);
```

---

## Producer Patterns

### 1. Basic Producer with Confirmations

```typescript
class TransactionProducer {
  private channel: amqp.Channel;

  constructor(private connection: amqp.Connection) {}

  async initialize(): Promise<void> {
    this.channel = await this.connection.createChannel();
    
    // Enable publisher confirms
    await this.channel.confirmChannel();
    
    await this.channel.assertExchange('transactions', 'topic', {
      durable: true
    });
  }

  async publishTransaction(transaction: any): Promise<boolean> {
    const routingKey = `transaction.${transaction.type}.${transaction.priority || 'normal'}`;
    
    try {
      // Wait for confirmation
      await this.channel.publish(
        'transactions',
        routingKey,
        Buffer.from(JSON.stringify(transaction)),
        {
          persistent: true, // Message survives broker restart
          mandatory: true, // Return if no queue matches
          headers: {
            'timestamp': Date.now(),
            'userId': transaction.userId
          }
        }
      );
      
      console.log(`Published transaction ${transaction.id}`);
      return true;
    } catch (error) {
      console.error('Failed to publish:', error);
      return false;
    }
  }

  async close(): Promise<void> {
    await this.channel.close();
  }
}

// Usage
const connection = await amqp.connect('amqp://localhost');
const producer = new TransactionProducer(connection);
await producer.initialize();

await producer.publishTransaction({
  id: 'tx123',
  userId: 'user1',
  type: 'deposit',
  amount: 100,
  priority: 'high'
});
```

### 2. Batch Publishing

```typescript
class BatchTransactionProducer {
  private channel: amqp.Channel;
  private batch: any[] = [];
  private batchSize = 100;
  private flushInterval: NodeJS.Timeout;

  constructor(private connection: amqp.Connection) {}

  async initialize(): Promise<void> {
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange('transactions', 'topic', { durable: true });
    
    // Auto-flush every 5 seconds
    this.flushInterval = setInterval(() => this.flush(), 5000);
  }

  async add(transaction: any): Promise<void> {
    this.batch.push(transaction);
    
    if (this.batch.length >= this.batchSize) {
      await this.flush();
    }
  }

  private async flush(): Promise<void> {
    if (this.batch.length === 0) return;

    const toPublish = [...this.batch];
    this.batch = [];

    for (const tx of toPublish) {
      const routingKey = `transaction.${tx.type}`;
      
      this.channel.publish(
        'transactions',
        routingKey,
        Buffer.from(JSON.stringify(tx)),
        { persistent: true }
      );
    }

    await this.channel.waitForConfirms();
    console.log(`Flushed ${toPublish.length} transactions`);
  }

  async close(): Promise<void> {
    clearInterval(this.flushInterval);
    await this.flush();
    await this.channel.close();
  }
}
```

---

## Consumer Patterns

### 1. Basic Consumer with Auto-Acknowledgment

```typescript
class TransactionConsumer {
  private channel: amqp.Channel;

  constructor(private connection: amqp.Connection) {}

  async initialize(): Promise<void> {
    this.channel = await this.connection.createChannel();
    
    // Set prefetch - only receive N messages at a time
    await this.channel.prefetch(10);
    
    await this.channel.assertExchange('transactions', 'topic', { durable: true });
    await this.channel.assertQueue('transaction.processor', {
      durable: true,
      arguments: {
        'x-max-priority': 10, // Support priority messages
        'x-message-ttl': 86400000, // 24 hours TTL
      }
    });
    
    await this.channel.bindQueue(
      'transaction.processor',
      'transactions',
      'transaction.#'
    );
  }

  async startConsuming(): Promise<void> {
    await this.channel.consume(
      'transaction.processor',
      async (msg) => {
        if (!msg) return;

        try {
          const transaction = JSON.parse(msg.content.toString());
          console.log('Processing transaction:', transaction.id);
          
          // Process transaction
          await this.processTransaction(transaction);
          
          // Acknowledge message
          this.channel.ack(msg);
        } catch (error) {
          console.error('Error processing transaction:', error);
          
          // Negative acknowledge - requeue if first attempt
          const redelivered = msg.fields.redelivered;
          this.channel.nack(msg, false, !redelivered);
        }
      },
      {
        noAck: false, // Manual acknowledgment
        consumerTag: 'tx-processor-1'
      }
    );
    
    console.log('Consumer started');
  }

  private async processTransaction(transaction: any): Promise<void> {
    // Simulate processing
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Update database, send notifications, etc.
    console.log(`Transaction ${transaction.id} processed`);
  }

  async close(): Promise<void> {
    await this.channel.close();
  }
}
```

### 2. Dead Letter Queue Pattern

```typescript
class TransactionConsumerWithDLQ {
  private channel: amqp.Channel;

  async initialize(): Promise<void> {
    this.channel = await this.connection.createChannel();
    await this.channel.prefetch(10);

    // Dead Letter Exchange and Queue
    await this.channel.assertExchange('transactions.dlx', 'topic', { durable: true });
    await this.channel.assertQueue('transactions.dead', {
      durable: true
    });
    await this.channel.bindQueue('transactions.dead', 'transactions.dlx', '#');

    // Main queue with DLX
    await this.channel.assertQueue('transactions.main', {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': 'transactions.dlx',
        'x-dead-letter-routing-key': 'failed',
        'x-max-retry': 3
      }
    });

    await this.channel.bindQueue('transactions.main', 'transactions', '#');
  }

  async startConsuming(): Promise<void> {
    await this.channel.consume('transactions.main', async (msg) => {
      if (!msg) return;

      const retryCount = (msg.properties.headers['x-retry-count'] || 0) as number;

      try {
        const transaction = JSON.parse(msg.content.toString());
        await this.processTransaction(transaction);
        
        this.channel.ack(msg);
      } catch (error) {
        console.error('Processing failed:', error);

        if (retryCount < 3) {
          // Retry with increased count
          this.channel.publish(
            'transactions',
            msg.fields.routingKey,
            msg.content,
            {
              ...msg.properties,
              headers: {
                ...msg.properties.headers,
                'x-retry-count': retryCount + 1
              }
            }
          );
          this.channel.ack(msg);
        } else {
          // Send to DLQ
          this.channel.nack(msg, false, false);
        }
      }
    });
  }

  private async processTransaction(transaction: any): Promise<void> {
    // Simulate occasional failures
    if (Math.random() < 0.1) {
      throw new Error('Random failure');
    }
    
    console.log(`Transaction ${transaction.id} processed`);
  }
}
```

### 3. Priority Queue Consumer

```typescript
class PriorityConsumer {
  async initialize(): Promise<void> {
    this.channel = await this.connection.createChannel();
    
    // Create queue with priority support
    await this.channel.assertQueue('transactions.priority', {
      durable: true,
      arguments: {
        'x-max-priority': 10
      }
    });
  }

  async publishWithPriority(transaction: any, priority: number): Promise<void> {
    this.channel.sendToQueue(
      'transactions.priority',
      Buffer.from(JSON.stringify(transaction)),
      {
        persistent: true,
        priority: Math.min(Math.max(priority, 1), 10) // Clamp 1-10
      }
    );
  }
}
```

---

## Advanced Patterns

### 1. Request-Reply Pattern

```typescript
// Server (Replier)
class TransactionProcessor {
  private channel: amqp.Channel;

  async initialize(): Promise<void> {
    this.channel = await this.connection.createChannel();
    await this.channel.assertQueue('rpc_queue', { durable: false });
    await this.channel.prefetch(1);
  }

  async startProcessing(): Promise<void> {
    await this.channel.consume('rpc_queue', async (msg) => {
      if (!msg) return;

      const transaction = JSON.parse(msg.content.toString());
      console.log('Processing RPC request:', transaction.id);

      try {
        // Process transaction
        const result = await this.processTransaction(transaction);

        // Send reply
        this.channel.sendToQueue(
          msg.properties.replyTo,
          Buffer.from(JSON.stringify(result)),
          {
            correlationId: msg.properties.correlationId
          }
        );

        this.channel.ack(msg);
      } catch (error) {
        // Send error response
        this.channel.sendToQueue(
          msg.properties.replyTo,
          Buffer.from(JSON.stringify({ error: error.message })),
          {
            correlationId: msg.properties.correlationId
          }
        );
        
        this.channel.ack(msg);
      }
    });
  }

  private async processTransaction(transaction: any): Promise<any> {
    await new Promise(resolve => setTimeout(resolve, 100));
    return { success: true, transactionId: transaction.id, balance: 1000 };
  }
}

// Client (Requester)
class TransactionClient {
  private channel: amqp.Channel;
  private replyQueue: string;
  private pendingRequests = new Map<string, { resolve: Function, reject: Function }>();

  async initialize(): Promise<void> {
    this.channel = await this.connection.createChannel();
    
    // Create temporary reply queue
    const q = await this.channel.assertQueue('', { exclusive: true });
    this.replyQueue = q.queue;

    // Consume replies
    await this.channel.consume(this.replyQueue, (msg) => {
      if (!msg) return;

      const correlationId = msg.properties.correlationId;
      const pending = this.pendingRequests.get(correlationId);

      if (pending) {
        const result = JSON.parse(msg.content.toString());
        
        if (result.error) {
          pending.reject(new Error(result.error));
        } else {
          pending.resolve(result);
        }
        
        this.pendingRequests.delete(correlationId);
      }
    }, { noAck: true });
  }

  async processTransaction(transaction: any): Promise<any> {
    const correlationId = Math.random().toString(36).substring(7);

    return new Promise((resolve, reject) => {
      this.pendingRequests.set(correlationId, { resolve, reject });

      this.channel.sendToQueue(
        'rpc_queue',
        Buffer.from(JSON.stringify(transaction)),
        {
          correlationId,
          replyTo: this.replyQueue
        }
      );

      // Timeout after 30 seconds
      setTimeout(() => {
        if (this.pendingRequests.has(correlationId)) {
          this.pendingRequests.delete(correlationId);
          reject(new Error('RPC timeout'));
        }
      }, 30000);
    });
  }
}

// Usage
const client = new TransactionClient(connection);
await client.initialize();

const result = await client.processTransaction({
  id: 'tx123',
  userId: 'user1',
  amount: 100
});

console.log('RPC result:', result);
```

### 2. Saga Pattern with RabbitMQ

```typescript
interface SagaStep {
  execute: () => Promise<void>;
  compensate: () => Promise<void>;
}

class TransactionSaga {
  private channel: amqp.Channel;
  private steps: SagaStep[] = [];
  private executedSteps: number = 0;

  constructor(private connection: amqp.Connection) {}

  async initialize(): Promise<void> {
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange('saga.events', 'topic', { durable: true });
  }

  addStep(step: SagaStep): void {
    this.steps.push(step);
  }

  async execute(): Promise<boolean> {
    try {
      for (const step of this.steps) {
        await step.execute();
        this.executedSteps++;
        
        // Publish progress event
        this.channel.publish(
          'saga.events',
          'saga.step.completed',
          Buffer.from(JSON.stringify({ step: this.executedSteps }))
        );
      }

      // All steps successful
      this.channel.publish(
        'saga.events',
        'saga.completed',
        Buffer.from(JSON.stringify({ success: true }))
      );

      return true;
    } catch (error) {
      console.error('Saga failed at step', this.executedSteps, error);
      
      // Compensate executed steps in reverse order
      await this.compensate();
      
      return false;
    }
  }

  private async compensate(): Promise<void> {
    console.log('Starting compensation...');
    
    for (let i = this.executedSteps - 1; i >= 0; i--) {
      try {
        await this.steps[i].compensate();
        
        this.channel.publish(
          'saga.events',
          'saga.compensated',
          Buffer.from(JSON.stringify({ step: i }))
        );
      } catch (error) {
        console.error(`Compensation failed for step ${i}:`, error);
        // Log to monitoring system
      }
    }

    this.channel.publish(
      'saga.events',
      'saga.failed',
      Buffer.from(JSON.stringify({ compensated: this.executedSteps }))
    );
  }
}

// Usage: Multi-step transaction
const saga = new TransactionSaga(connection);
await saga.initialize();

saga.addStep({
  execute: async () => {
    console.log('Step 1: Deduct balance');
    // await deductBalance(userId, amount);
  },
  compensate: async () => {
    console.log('Compensate Step 1: Restore balance');
    // await restoreBalance(userId, amount);
  }
});

saga.addStep({
  execute: async () => {
    console.log('Step 2: Record transaction');
    // await recordTransaction(tx);
  },
  compensate: async () => {
    console.log('Compensate Step 2: Delete transaction');
    // await deleteTransaction(txId);
  }
});

saga.addStep({
  execute: async () => {
    console.log('Step 3: Send notification');
    // await sendNotification(userId);
  },
  compensate: async () => {
    console.log('Compensate Step 3: Cancel notification');
    // Notifications usually can't be compensated
  }
});

const success = await saga.execute();
console.log('Saga result:', success);
```

---

## Monitoring and Management

```typescript
class RabbitMQMonitor {
  constructor(
    private managementUrl: string = 'http://localhost:15672',
    private username: string = 'guest',
    private password: string = 'guest'
  ) {}

  async getQueueStats(queueName: string): Promise<any> {
    const auth = Buffer.from(`${this.username}:${this.password}`).toString('base64');
    
    const response = await fetch(
      `${this.managementUrl}/api/queues/%2F/${queueName}`,
      {
        headers: {
          'Authorization': `Basic ${auth}`
        }
      }
    );

    return response.json();
  }

  async purgeQueue(queueName: string): Promise<void> {
    const auth = Buffer.from(`${this.username}:${this.password}`).toString('base64');
    
    await fetch(
      `${this.managementUrl}/api/queues/%2F/${queueName}/contents`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Basic ${auth}`
        }
      }
    );
  }

  async getConnectionCount(): Promise<number> {
    const auth = Buffer.from(`${this.username}:${this.password}`).toString('base64');
    
    const response = await fetch(
      `${this.managementUrl}/api/connections`,
      {
        headers: {
          'Authorization': `Basic ${auth}`
        }
      }
    );

    const connections = await response.json();
    return connections.length;
  }
}
```

---

## Interview Questions

### Conceptual

1. **Q: Explain the difference between RabbitMQ and Kafka.**
   - A: RabbitMQ is a message broker (push model), supports multiple protocols, complex routing, guarantees message order per queue. Kafka is a distributed log (pull model), optimized for high throughput, replay capability, partitioned topics. Use RabbitMQ for task queues, Kafka for event streaming.

2. **Q: What happens if a consumer crashes while processing a message?**
   - A: If using manual acknowledgment, unacked messages are requeued when consumer disconnects. Use prefetch limit to minimize requeued messages. Implement idempotency in consumers to handle duplicate processing.

3. **Q: How do you ensure message delivery reliability?**
   - A: Publisher confirms, persistent messages, durable queues/exchanges, manual acknowledgments, dead letter queues for failed messages, and monitoring.

### Practical

4. **Q: Design a financial transaction processing system with RabbitMQ.**
   - Use topic exchange for routing by transaction type
   - Priority queue for VIP/high-value transactions
   - Dead letter queue for failures
   - Request-reply for synchronous operations
   - Saga pattern for multi-step transactions

5. **Q: How would you handle message ordering in RabbitMQ?**
   - Use single queue for ordered messages
   - Single consumer or consumer with locks
   - Use consistent hashing for routing related messages to same queue
   - Sequence numbers in messages for validation

---

## Best Practices

1. ✅ **Enable publisher confirms** for reliable delivery
2. ✅ **Use persistent messages** for critical data
3. ✅ **Set prefetch limit** to control consumer load
4. ✅ **Implement dead letter queues** for failed messages
5. ✅ **Use manual acknowledgments** for safety
6. ✅ **Monitor queue depths** to detect issues
7. ✅ **Set message TTL** to prevent buildup
8. ✅ **Implement idempotent consumers** for safety
9. ✅ **Use connection pooling** for efficiency
10. ✅ **Handle backpressure** with prefetch and flow control

---

**Next:** [Apache Kafka](./08-kafka.md)
