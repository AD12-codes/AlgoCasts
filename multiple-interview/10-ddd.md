# Domain-Driven Design (DDD)

## Overview

Domain-Driven Design is an approach to software development that focuses on modeling software based on the business domain. Critical for complex financial systems where business logic must be accurately represented.

---

## Core Building Blocks

### 1. Entities

Objects with a distinct identity that runs through time and different states.

```typescript
// Entity - has identity (ID) that persists through changes
class Account {
  constructor(
    private readonly id: string,
    private balance: number,
    private readonly userId: string,
    private status: AccountStatus,
    private readonly createdAt: Date
  ) {}

  // Business logic methods
  deposit(amount: number): void {
    if (amount <= 0) {
      throw new Error('Deposit amount must be positive');
    }
    
    if (this.status !== AccountStatus.Active) {
      throw new Error('Cannot deposit to inactive account');
    }

    this.balance += amount;
  }

  withdraw(amount: number): void {
    if (amount <= 0) {
      throw new Error('Withdrawal amount must be positive');
    }

    if (this.status !== AccountStatus.Active) {
      throw new Error('Cannot withdraw from inactive account');
    }

    if (this.balance < amount) {
      throw new Error('Insufficient funds');
    }

    this.balance -= amount;
  }

  freeze(): void {
    this.status = AccountStatus.Frozen;
  }

  unfreeze(): void {
    this.status = AccountStatus.Active;
  }

  // Getters
  getId(): string {
    return this.id;
  }

  getBalance(): number {
    return this.balance;
  }

  getStatus(): AccountStatus {
    return this.status;
  }

  // Equality based on ID
  equals(other: Account): boolean {
    return this.id === other.id;
  }
}

enum AccountStatus {
  Active = 'ACTIVE',
  Frozen = 'FROZEN',
  Closed = 'CLOSED'
}
```

### 2. Value Objects

Objects that have no conceptual identity, defined only by their attributes.

```typescript
// Value Object - no identity, immutable, compared by value
class Money {
  constructor(
    private readonly amount: number,
    private readonly currency: string
  ) {
    if (amount < 0) {
      throw new Error('Amount cannot be negative');
    }
    if (!['USD', 'EUR', 'GBP'].includes(currency)) {
      throw new Error('Unsupported currency');
    }
  }

  add(other: Money): Money {
    this.ensureSameCurrency(other);
    return new Money(this.amount + other.amount, this.currency);
  }

  subtract(other: Money): Money {
    this.ensureSameCurrency(other);
    return new Money(this.amount - other.amount, this.currency);
  }

  multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currency);
  }

  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency;
  }

  greaterThan(other: Money): boolean {
    this.ensureSameCurrency(other);
    return this.amount > other.amount;
  }

  private ensureSameCurrency(other: Money): void {
    if (this.currency !== other.currency) {
      throw new Error('Cannot operate on different currencies');
    }
  }

  getAmount(): number {
    return this.amount;
  }

  getCurrency(): string {
    return this.currency;
  }
}

// Usage
const price = new Money(100, 'USD');
const tax = new Money(10, 'USD');
const total = price.add(tax); // Money { amount: 110, currency: 'USD' }
```

### 3. Aggregates

Cluster of domain objects treated as a single unit, with one root entity.

```typescript
// Aggregate Root
class Transaction {
  private readonly id: string;
  private readonly userId: string;
  private readonly amount: Money;
  private readonly type: TransactionType;
  private status: TransactionStatus;
  private readonly createdAt: Date;
  private processedAt?: Date;
  private readonly items: TransactionItem[] = []; // Aggregate children

  constructor(
    id: string,
    userId: string,
    amount: Money,
    type: TransactionType
  ) {
    this.id = id;
    this.userId = userId;
    this.amount = amount;
    this.type = type;
    this.status = TransactionStatus.Pending;
    this.createdAt = new Date();
  }

  // Only aggregate root can be accessed from outside
  // Children (items) can only be accessed through root

  addItem(description: string, amount: Money): void {
    if (this.status !== TransactionStatus.Pending) {
      throw new Error('Cannot add items to non-pending transaction');
    }

    const item = new TransactionItem(
      this.generateItemId(),
      this.id,
      description,
      amount
    );

    this.items.push(item);
  }

  process(): void {
    if (this.status !== TransactionStatus.Pending) {
      throw new Error('Transaction already processed');
    }

    // Business rules
    this.validateItems();
    
    this.status = TransactionStatus.Completed;
    this.processedAt = new Date();
  }

  fail(reason: string): void {
    if (this.status === TransactionStatus.Completed) {
      throw new Error('Cannot fail completed transaction');
    }

    this.status = TransactionStatus.Failed;
  }

  private validateItems(): void {
    if (this.items.length === 0 && this.type === TransactionType.Purchase) {
      throw new Error('Purchase transaction must have items');
    }

    const totalAmount = this.items.reduce(
      (sum, item) => sum.add(item.getAmount()),
      new Money(0, this.amount.getCurrency())
    );

    if (!totalAmount.equals(this.amount)) {
      throw new Error('Items total does not match transaction amount');
    }
  }

  // Aggregate invariants protection
  getItems(): ReadonlyArray<TransactionItem> {
    return [...this.items]; // Return copy to prevent external modification
  }

  private generateItemId(): string {
    return `${this.id}-item-${this.items.length + 1}`;
  }

  // Getters
  getId(): string { return this.id; }
  getUserId(): string { return this.userId; }
  getAmount(): Money { return this.amount; }
  getStatus(): TransactionStatus { return this.status; }
}

// Aggregate child - only accessed through root
class TransactionItem {
  constructor(
    private readonly id: string,
    private readonly transactionId: string,
    private readonly description: string,
    private readonly amount: Money
  ) {}

  getId(): string { return this.id; }
  getAmount(): Money { return this.amount; }
}

enum TransactionType {
  Deposit = 'DEPOSIT',
  Withdrawal = 'WITHDRAWAL',
  Purchase = 'PURCHASE'
}

enum TransactionStatus {
  Pending = 'PENDING',
  Completed = 'COMPLETED',
  Failed = 'FAILED'
}
```

### 4. Domain Services

Operations that don't naturally belong to an entity or value object.

```typescript
// Domain Service - stateless, operates on domain objects
class TransferService {
  transfer(
    fromAccount: Account,
    toAccount: Account,
    amount: Money
  ): void {
    // Domain logic that involves multiple aggregates
    if (fromAccount.getId() === toAccount.getId()) {
      throw new Error('Cannot transfer to same account');
    }

    // Withdraw from source
    fromAccount.withdraw(amount.getAmount());

    // Deposit to destination
    toAccount.deposit(amount.getAmount());
  }
}

class FraudDetectionService {
  isTransactionSuspicious(
    transaction: Transaction,
    account: Account,
    recentTransactions: Transaction[]
  ): boolean {
    // Complex domain logic
    const amount = transaction.getAmount().getAmount();
    
    // Check if amount exceeds account balance significantly
    if (amount > account.getBalance() * 10) {
      return true;
    }

    // Check frequency of recent transactions
    const recentCount = recentTransactions.filter(
      tx => tx.getUserId() === transaction.getUserId()
    ).length;

    if (recentCount > 100) {
      return true;
    }

    return false;
  }
}
```

### 5. Repositories

Abstraction for accessing aggregates from persistence.

```typescript
// Repository interface - part of domain layer
interface AccountRepository {
  findById(id: string): Promise<Account | null>;
  findByUserId(userId: string): Promise<Account[]>;
  save(account: Account): Promise<void>;
  delete(id: string): Promise<void>;
}

// Implementation - in infrastructure layer
class PostgresAccountRepository implements AccountRepository {
  constructor(private pool: any) {}

  async findById(id: string): Promise<Account | null> {
    const result = await this.pool.query(
      'SELECT * FROM accounts WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToAccount(result.rows[0]);
  }

  async findByUserId(userId: string): Promise<Account[]> {
    const result = await this.pool.query(
      'SELECT * FROM accounts WHERE user_id = $1',
      [userId]
    );

    return result.rows.map(row => this.mapToAccount(row));
  }

  async save(account: Account): Promise<void> {
    await this.pool.query(
      `INSERT INTO accounts (id, user_id, balance, status, created_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) 
       DO UPDATE SET balance = $3, status = $4`,
      [
        account.getId(),
        account.getUserId(),
        account.getBalance(),
        account.getStatus(),
        new Date()
      ]
    );
  }

  async delete(id: string): Promise<void> {
    await this.pool.query('DELETE FROM accounts WHERE id = $1', [id]);
  }

  private mapToAccount(row: any): Account {
    return new Account(
      row.id,
      row.balance,
      row.user_id,
      row.status,
      row.created_at
    );
  }
}
```

---

## Layered Architecture

```typescript
// 1. Domain Layer - core business logic
// domain/account.entity.ts
export class Account {
  // Entity implementation
}

// domain/money.value-object.ts
export class Money {
  // Value object implementation
}

// domain/account.repository.ts
export interface AccountRepository {
  // Repository interface
}

// 2. Application Layer - use cases/application services
// application/create-account.use-case.ts
export class CreateAccountUseCase {
  constructor(
    private accountRepository: AccountRepository,
    private eventPublisher: EventPublisher
  ) {}

  async execute(command: CreateAccountCommand): Promise<string> {
    // Validate command
    if (!command.userId) {
      throw new Error('User ID is required');
    }

    // Create domain object
    const account = new Account(
      this.generateId(),
      0,
      command.userId,
      AccountStatus.Active,
      new Date()
    );

    // Save
    await this.accountRepository.save(account);

    // Publish domain event
    await this.eventPublisher.publish({
      type: 'AccountCreated',
      data: {
        accountId: account.getId(),
        userId: account.getUserId()
      }
    });

    return account.getId();
  }

  private generateId(): string {
    return `acc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

interface CreateAccountCommand {
  userId: string;
}

// 3. Infrastructure Layer - external concerns
// infrastructure/postgres-account.repository.ts
export class PostgresAccountRepository implements AccountRepository {
  // Implementation with database
}

// 4. Presentation Layer - API/UI
// presentation/account.controller.ts
export class AccountController {
  constructor(
    private createAccountUseCase: CreateAccountUseCase,
    private getAccountUseCase: GetAccountUseCase
  ) {}

  async createAccount(req: Request, res: Response): Promise<void> {
    try {
      const accountId = await this.createAccountUseCase.execute({
        userId: req.body.userId
      });

      res.status(201).json({ accountId });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
}
```

---

## Domain Events

```typescript
// Domain Event
interface DomainEvent {
  eventId: string;
  eventType: string;
  aggregateId: string;
  occurredAt: Date;
  data: any;
}

class AccountDebitedEvent implements DomainEvent {
  eventId: string;
  eventType = 'AccountDebited';
  aggregateId: string;
  occurredAt: Date;
  
  constructor(
    public accountId: string,
    public amount: number,
    public transactionId: string
  ) {
    this.eventId = this.generateId();
    this.aggregateId = accountId;
    this.occurredAt = new Date();
  }

  private generateId(): string {
    return `evt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  get data(): any {
    return {
      accountId: this.accountId,
      amount: this.amount,
      transactionId: this.transactionId
    };
  }
}

// Entity with domain events
class Account {
  private domainEvents: DomainEvent[] = [];

  withdraw(amount: number, transactionId: string): void {
    // Business logic
    if (this.balance < amount) {
      throw new Error('Insufficient funds');
    }

    this.balance -= amount;

    // Raise domain event
    this.domainEvents.push(
      new AccountDebitedEvent(this.id, amount, transactionId)
    );
  }

  getDomainEvents(): DomainEvent[] {
    return [...this.domainEvents];
  }

  clearDomainEvents(): void {
    this.domainEvents = [];
  }
}

// Event dispatcher
class EventDispatcher {
  private handlers = new Map<string, Array<(event: DomainEvent) => Promise<void>>>();

  register(eventType: string, handler: (event: DomainEvent) => Promise<void>): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler);
  }

  async dispatch(event: DomainEvent): Promise<void> {
    const handlers = this.handlers.get(event.eventType) || [];
    
    await Promise.all(
      handlers.map(handler => handler(event))
    );
  }
}

// Usage in repository
class AccountRepository {
  constructor(
    private pool: any,
    private eventDispatcher: EventDispatcher
  ) {}

  async save(account: Account): Promise<void> {
    // Save aggregate
    await this.pool.query(/* ... */);

    // Dispatch domain events
    const events = account.getDomainEvents();
    for (const event of events) {
      await this.eventDispatcher.dispatch(event);
    }

    account.clearDomainEvents();
  }
}
```

---

## Ubiquitous Language

Define a common vocabulary between developers and domain experts.

```typescript
// Bad: Technical terms
class UserMoneyContainer {
  addMoney(value: number): void {}
  removeMoney(value: number): void {}
}

// Good: Domain language
class Account {
  deposit(amount: Money): void {}  // Domain experts say "deposit"
  withdraw(amount: Money): void {} // Domain experts say "withdraw"
}

// Use domain terminology everywhere
enum TransactionStatus {
  Pending = 'PENDING',           // Not "WAITING" or "QUEUED"
  Completed = 'COMPLETED',       // Not "DONE" or "FINISHED"
  Failed = 'FAILED',             // Not "ERROR" or "REJECTED"
  Refunded = 'REFUNDED'          // Domain-specific status
}
```

---

## Interview Questions

### Conceptual

1. **Q: What's the difference between Entity and Value Object?**
   - A: Entity has identity and continuity (same object over time even if attributes change). Value Object has no identity, immutable, compared by value. Example: Account (entity) vs Money (value object).

2. **Q: What is an Aggregate and why is it important?**
   - A: Aggregate is a cluster of objects treated as one unit with a root entity. Ensures consistency boundaries, controls access to children, maintains invariants. Example: Transaction aggregate with TransactionItems.

3. **Q: Explain Ubiquitous Language in DDD.**
   - A: Common vocabulary shared by developers and domain experts used in code, discussions, and documentation. Reduces translation overhead and miscommunication. Example: Use "deposit/withdraw" not "add/remove money".

### Practical

4. **Q: Design a betting system using DDD.**
   ```typescript
   // Aggregate
   class Bet {
     private status: BetStatus;
     private selections: BetSelection[];
     
     place(): void {
       this.validateSelections();
       this.status = BetStatus.Placed;
     }
     
     settle(result: MatchResult): void {
       const won = this.evaluate(result);
       this.status = won ? BetStatus.Won : BetStatus.Lost;
     }
   }
   
   // Value Object
   class Odds {
     constructor(
       private readonly decimal: number
     ) {
       if (decimal < 1) throw new Error('Invalid odds');
     }
     
     calculatePayout(stake: Money): Money {
       return stake.multiply(this.decimal);
     }
   }
   ```

5. **Q: How would you handle transaction consistency across multiple aggregates?**
   - Use domain events for eventual consistency
   - Saga pattern for complex workflows
   - Two-phase commit for immediate consistency (when necessary)
   - Keep aggregates small to reduce need for cross-aggregate transactions

---

## Best Practices

1. ✅ **Keep aggregates small** - only what needs consistency
2. ✅ **Reference other aggregates by ID** - not object references
3. ✅ **Use domain events** for cross-aggregate coordination
4. ✅ **Make value objects immutable** - ensures consistency
5. ✅ **Put business logic in domain layer** - not in services/controllers
6. ✅ **Use ubiquitous language** everywhere in code
7. ✅ **Protect aggregate invariants** - validate in constructors/methods
8. ✅ **Repositories work with aggregates** - not individual entities
9. ✅ **Domain layer has no dependencies** - on infrastructure
10. ✅ **Model behavior, not just data** - rich domain model

---

**Next:** [Hexagonal Architecture](./11-hexagonal-architecture.md)
