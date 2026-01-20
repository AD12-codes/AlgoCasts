# Architecture Patterns: Hexagonal, Clean, CQRS, Event-Driven

## Hexagonal Architecture (Ports & Adapters)

### Core Concept

Isolate core business logic from external concerns. Application core communicates with outside world through ports (interfaces) and adapters (implementations).

### Structure

```
┌─────────────────────────────────────┐
│         Infrastructure              │
│  (Adapters - Implementation)        │
│  ┌────────────────────────────┐     │
│  │    Application Core        │     │
│  │  (Business Logic/Domain)   │     │
│  │                            │     │
│  │    ┌──────────────┐        │     │
│  │    │  Domain      │        │     │
│  │    │  Entities    │        │     │
│  │    └──────────────┘        │     │
│  └────────────────────────────┘     │
│         ↑           ↑               │
│      Ports       Ports              │
│         ↓           ↓               │
│    REST API    PostgreSQL           │
└─────────────────────────────────────┘
```

### Implementation

```typescript
// CORE - Domain Layer
class Transaction {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public amount: number,
    public status: TransactionStatus
  ) {}

  process(): void {
    if (this.status !== TransactionStatus.Pending) {
      throw new Error("Transaction already processed");
    }
    this.status = TransactionStatus.Completed;
  }
}

// PORT - Interface (defined in core)
interface TransactionRepository {
  save(transaction: Transaction): Promise<void>;
  findById(id: string): Promise<Transaction | null>;
}

interface NotificationService {
  sendEmail(to: string, subject: string, body: string): Promise<void>;
}

// ADAPTER - Implementation (infrastructure)
class PostgresTransactionRepository implements TransactionRepository {
  constructor(private pool: any) {}

  async save(transaction: Transaction): Promise<void> {
    await this.pool.query("INSERT INTO transactions VALUES ($1, $2, $3, $4)", [
      transaction.id,
      transaction.userId,
      transaction.amount,
      transaction.status,
    ]);
  }

  async findById(id: string): Promise<Transaction | null> {
    const result = await this.pool.query(
      "SELECT * FROM transactions WHERE id = $1",
      [id]
    );
    return result.rows[0] ? this.mapToTransaction(result.rows[0]) : null;
  }

  private mapToTransaction(row: any): Transaction {
    return new Transaction(row.id, row.user_id, row.amount, row.status);
  }
}

class EmailNotificationService implements NotificationService {
  async sendEmail(to: string, subject: string, body: string): Promise<void> {
    // Send email via external service
    console.log(`Sending email to ${to}: ${subject}`);
  }
}

// APPLICATION SERVICE - Use Case
class ProcessTransactionUseCase {
  constructor(
    private transactionRepository: TransactionRepository,
    private notificationService: NotificationService
  ) {}

  async execute(transactionId: string): Promise<void> {
    const transaction = await this.transactionRepository.findById(
      transactionId
    );

    if (!transaction) {
      throw new Error("Transaction not found");
    }

    transaction.process();

    await this.transactionRepository.save(transaction);
    await this.notificationService.sendEmail(
      "user@example.com",
      "Transaction Processed",
      `Your transaction ${transactionId} has been processed`
    );
  }
}

// DEPENDENCY INJECTION
const pool = new Pool(/* config */);
const transactionRepository = new PostgresTransactionRepository(pool);
const notificationService = new EmailNotificationService();
const processTransactionUseCase = new ProcessTransactionUseCase(
  transactionRepository,
  notificationService
);
```

---

## Clean Architecture

### Layers (Dependency Rule: Dependencies point inward)

```
┌──────────────────────────────────────────┐
│  Frameworks & Drivers (Infrastructure)   │ ← Outermost
├──────────────────────────────────────────┤
│  Interface Adapters (Controllers, etc.)  │
├──────────────────────────────────────────┤
│  Application Business Rules (Use Cases)  │
├──────────────────────────────────────────┤
│  Enterprise Business Rules (Entities)    │ ← Innermost
└──────────────────────────────────────────┘
```

### Implementation

```typescript
// 1. ENTITIES (Enterprise Business Rules)
// entities/account.ts
export class Account {
  constructor(
    private id: string,
    private balance: number,
    private userId: string
  ) {}

  withdraw(amount: number): void {
    if (this.balance < amount) {
      throw new Error("Insufficient funds");
    }
    this.balance -= amount;
  }

  deposit(amount: number): void {
    this.balance += amount;
  }

  getBalance(): number {
    return this.balance;
  }
}

// 2. USE CASES (Application Business Rules)
// use-cases/withdraw-money.use-case.ts
export interface WithdrawMoneyRequest {
  accountId: string;
  amount: number;
}

export interface WithdrawMoneyResponse {
  success: boolean;
  newBalance: number;
}

export interface AccountGateway {
  getAccountById(id: string): Promise<Account | null>;
  updateAccount(account: Account): Promise<void>;
}

export class WithdrawMoneyUseCase {
  constructor(private accountGateway: AccountGateway) {}

  async execute(request: WithdrawMoneyRequest): Promise<WithdrawMoneyResponse> {
    const account = await this.accountGateway.getAccountById(request.accountId);

    if (!account) {
      throw new Error("Account not found");
    }

    account.withdraw(request.amount);

    await this.accountGateway.updateAccount(account);

    return {
      success: true,
      newBalance: account.getBalance(),
    };
  }
}

// 3. INTERFACE ADAPTERS (Controllers, Presenters)
// controllers/account.controller.ts
export class AccountController {
  constructor(private withdrawMoneyUseCase: WithdrawMoneyUseCase) {}

  async withdraw(req: Request, res: Response): Promise<void> {
    try {
      const response = await this.withdrawMoneyUseCase.execute({
        accountId: req.params.accountId,
        amount: req.body.amount,
      });

      res.json({
        success: response.success,
        balance: response.newBalance,
      });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
}

// 4. FRAMEWORKS & DRIVERS (Database, Web Framework)
// infrastructure/postgres-account.gateway.ts
export class PostgresAccountGateway implements AccountGateway {
  constructor(private pool: any) {}

  async getAccountById(id: string): Promise<Account | null> {
    const result = await this.pool.query(
      "SELECT * FROM accounts WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) return null;

    const row = result.rows[0];
    return new Account(row.id, row.balance, row.user_id);
  }

  async updateAccount(account: Account): Promise<void> {
    await this.pool.query("UPDATE accounts SET balance = $1 WHERE id = $2", [
      account.getBalance(),
      account.id,
    ]);
  }
}

// Wire everything together (main.ts)
const pool = new Pool(/* config */);
const accountGateway = new PostgresAccountGateway(pool);
const withdrawMoneyUseCase = new WithdrawMoneyUseCase(accountGateway);
const accountController = new AccountController(withdrawMoneyUseCase);
```

---

## CQRS (Command Query Responsibility Segregation)

### Concept

Separate read and write operations into different models.

### Implementation

```typescript
// COMMAND SIDE (Write Model)
interface CreateTransactionCommand {
  userId: string;
  amount: number;
  type: string;
}

class TransactionCommandHandler {
  constructor(
    private writeRepository: TransactionWriteRepository,
    private eventBus: EventBus
  ) {}

  async handleCreateTransaction(
    command: CreateTransactionCommand
  ): Promise<string> {
    const transaction = new Transaction(
      this.generateId(),
      command.userId,
      command.amount,
      command.type
    );

    await this.writeRepository.save(transaction);

    // Publish event for read model
    await this.eventBus.publish({
      type: "TransactionCreated",
      data: {
        id: transaction.id,
        userId: transaction.userId,
        amount: transaction.amount,
        type: transaction.type,
        timestamp: Date.now(),
      },
    });

    return transaction.id;
  }

  private generateId(): string {
    return `tx-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// QUERY SIDE (Read Model)
interface TransactionListQuery {
  userId: string;
  limit?: number;
  offset?: number;
}

interface TransactionListView {
  id: string;
  amount: number;
  type: string;
  createdAt: Date;
}

class TransactionQueryHandler {
  constructor(private readRepository: TransactionReadRepository) {}

  async getTransactions(
    query: TransactionListQuery
  ): Promise<TransactionListView[]> {
    // Read from optimized read model (could be different DB, cache, etc.)
    return this.readRepository.findByUserId(
      query.userId,
      query.limit || 50,
      query.offset || 0
    );
  }

  async getTransactionSummary(userId: string): Promise<any> {
    // Pre-computed aggregations in read model
    return this.readRepository.getSummary(userId);
  }
}

// READ MODEL PROJECTOR (Updates read model based on events)
class TransactionProjector {
  constructor(
    private readRepository: TransactionReadRepository,
    private eventBus: EventBus
  ) {}

  async start(): Promise<void> {
    await this.eventBus.subscribe("TransactionCreated", async (event) => {
      await this.readRepository.insert({
        id: event.data.id,
        userId: event.data.userId,
        amount: event.data.amount,
        type: event.data.type,
        createdAt: new Date(event.data.timestamp),
      });
    });
  }
}

// Different repositories for read and write
class TransactionWriteRepository {
  async save(transaction: Transaction): Promise<void> {
    // Optimized for writes
    await this.pool.query("INSERT INTO transactions VALUES ($1, $2, $3, $4)", [
      transaction.id,
      transaction.userId,
      transaction.amount,
      transaction.type,
    ]);
  }
}

class TransactionReadRepository {
  async findByUserId(
    userId: string,
    limit: number,
    offset: number
  ): Promise<TransactionListView[]> {
    // Optimized for reads (denormalized, indexed, cached)
    const result = await this.pool.query(
      "SELECT * FROM transaction_list_view WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3",
      [userId, limit, offset]
    );
    return result.rows;
  }

  async getSummary(userId: string): Promise<any> {
    // Pre-computed summary
    const result = await this.pool.query(
      "SELECT * FROM transaction_summary WHERE user_id = $1",
      [userId]
    );
    return result.rows[0];
  }

  async insert(transaction: TransactionListView): Promise<void> {
    await this.pool.query(
      "INSERT INTO transaction_list_view VALUES ($1, $2, $3, $4, $5)",
      [
        transaction.id,
        transaction.userId,
        transaction.amount,
        transaction.type,
        transaction.createdAt,
      ]
    );

    // Update summary
    await this.updateSummary(transaction.userId);
  }

  private async updateSummary(userId: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO transaction_summary (user_id, total_transactions, total_amount)
       VALUES ($1, 1, $2)
       ON CONFLICT (user_id)
       DO UPDATE SET
         total_transactions = transaction_summary.total_transactions + 1,
         total_amount = transaction_summary.total_amount + EXCLUDED.total_amount`,
      [userId, 0]
    );
  }
}
```

---

## Event-Driven Architecture

### Concept

System components communicate through events. Loose coupling, scalability, eventual consistency.

### Implementation

```typescript
// EVENT DEFINITION
interface DomainEvent {
  eventId: string;
  eventType: string;
  aggregateId: string;
  timestamp: number;
  data: any;
}

class TransactionCreatedEvent implements DomainEvent {
  eventId: string;
  eventType = "TransactionCreated";

  constructor(
    public aggregateId: string,
    public data: {
      userId: string;
      amount: number;
      type: string;
    }
  ) {
    this.eventId = this.generateId();
    this.timestamp = Date.now();
  }

  timestamp: number;

  private generateId(): string {
    return `evt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// EVENT BUS
interface EventBus {
  publish(event: DomainEvent): Promise<void>;
  subscribe(
    eventType: string,
    handler: (event: DomainEvent) => Promise<void>
  ): void;
}

class KafkaEventBus implements EventBus {
  constructor(private producer: any, private consumer: any) {}

  async publish(event: DomainEvent): Promise<void> {
    await this.producer.send({
      topic: "domain.events",
      messages: [
        {
          key: event.aggregateId,
          value: JSON.stringify(event),
          headers: {
            "event-type": event.eventType,
            "event-id": event.eventId,
          },
        },
      ],
    });
  }

  async subscribe(
    eventType: string,
    handler: (event: DomainEvent) => Promise<void>
  ): void {
    await this.consumer.subscribe({ topic: "domain.events" });

    await this.consumer.run({
      eachMessage: async ({ message }) => {
        const event = JSON.parse(message.value.toString());

        if (event.eventType === eventType) {
          await handler(event);
        }
      },
    });
  }
}

// EVENT HANDLERS
class EmailNotificationHandler {
  async handle(event: TransactionCreatedEvent): Promise<void> {
    console.log(`Sending email for transaction ${event.aggregateId}`);
    // Send email notification
  }
}

class FraudDetectionHandler {
  async handle(event: TransactionCreatedEvent): Promise<void> {
    console.log(`Checking transaction ${event.aggregateId} for fraud`);
    // Run fraud detection
    if (event.data.amount > 10000) {
      // Trigger alert
    }
  }
}

class AnalyticsHandler {
  async handle(event: TransactionCreatedEvent): Promise<void> {
    console.log(`Recording analytics for transaction ${event.aggregateId}`);
    // Update analytics database
  }
}

// REGISTER HANDLERS
const eventBus = new KafkaEventBus(producer, consumer);

eventBus.subscribe("TransactionCreated", (event) =>
  new EmailNotificationHandler().handle(event as TransactionCreatedEvent)
);

eventBus.subscribe("TransactionCreated", (event) =>
  new FraudDetectionHandler().handle(event as TransactionCreatedEvent)
);

eventBus.subscribe("TransactionCreated", (event) =>
  new AnalyticsHandler().handle(event as TransactionCreatedEvent)
);

// PUBLISH EVENT
const event = new TransactionCreatedEvent("tx123", {
  userId: "user1",
  amount: 1000,
  type: "deposit",
});

await eventBus.publish(event);
```

### Event Sourcing Pattern

```typescript
// Store all changes as events
class EventStore {
  private events: DomainEvent[] = [];

  async append(event: DomainEvent): Promise<void> {
    this.events.push(event);
    // Persist to Kafka or database
  }

  async getEvents(aggregateId: string): Promise<DomainEvent[]> {
    return this.events.filter((e) => e.aggregateId === aggregateId);
  }
}

// Rebuild state from events
class Account {
  private balance: number = 0;
  private transactions: string[] = [];

  static async fromEvents(events: DomainEvent[]): Promise<Account> {
    const account = new Account();

    for (const event of events) {
      account.apply(event);
    }

    return account;
  }

  private apply(event: DomainEvent): void {
    switch (event.eventType) {
      case "AccountCreated":
        // Initialize account
        break;
      case "MoneyDeposited":
        this.balance += event.data.amount;
        this.transactions.push(event.eventId);
        break;
      case "MoneyWithdrawn":
        this.balance -= event.data.amount;
        this.transactions.push(event.eventId);
        break;
    }
  }

  getBalance(): number {
    return this.balance;
  }
}

// Usage
const eventStore = new EventStore();
const events = await eventStore.getEvents("account-123");
const account = await Account.fromEvents(events);
console.log("Current balance:", account.getBalance());
```

---

## Comparison & When to Use

| Pattern          | Best For                                    | Avoid When                   |
| ---------------- | ------------------------------------------- | ---------------------------- |
| **Hexagonal**    | Isolating business logic, testability       | Simple CRUD apps             |
| **Clean**        | Enterprise apps, long-term maintainability  | Rapid prototypes             |
| **CQRS**         | Different read/write patterns, high scale   | Simple domains               |
| **Event-Driven** | Microservices, loose coupling, audit trails | Immediate consistency needed |

---

## Interview Questions

**Q: When would you use CQRS?**

- Different read/write optimization needs
- Complex queries that don't fit write model
- High read/write ratio disparity
- Need for eventual consistency acceptable

**Q: Drawbacks of Event-Driven Architecture?**

- Eventual consistency complexity
- Debugging distributed flows
- Event versioning challenges
- Increased operational complexity

**Q: How do these patterns work together?**

- Clean/Hexagonal provides structure
- DDD models business domain
- CQRS separates concerns
- Event-Driven enables communication

---

**References:**

- [CAP Theorem](../system-design-guide/01a-cap-theorem.md)
- [Consistency Models](../system-design-guide/01b-consistency-models.md)
- [Scaling Patterns](../system-design-guide/01c-scaling-patterns.md)

**Next:** [Package Managers & Tooling](./12-tooling.md)
