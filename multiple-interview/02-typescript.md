# TypeScript Fundamentals

## Overview

TypeScript is a statically typed superset of JavaScript that adds optional type annotations, enabling better tooling, early error detection, and improved code maintainability—critical for large-scale financial systems in iGaming.

---

## Core Type System

### 1. Basic Types

```typescript
// Primitives
let userId: string = "user123";
let balance: number = 1000.5;
let isActive: boolean = true;
let lastLogin: Date = new Date();

// Arrays
let transactions: number[] = [100, 200, 300];
let transactionIds: Array<string> = ["tx1", "tx2", "tx3"];

// Tuples - fixed length arrays with known types
let transaction: [string, number, Date] = ["tx1", 500, new Date()];

// Enums
enum TransactionType {
  Deposit = "DEPOSIT",
  Withdrawal = "WITHDRAWAL",
  Bet = "BET",
  Win = "WIN",
  Refund = "REFUND",
}

enum TransactionStatus {
  Pending, // 0
  Processing, // 1
  Completed, // 2
  Failed, // 3
}

// Usage
const txType: TransactionType = TransactionType.Deposit;
const status: TransactionStatus = TransactionStatus.Processing;

// Any (avoid when possible)
let dynamicData: any = { foo: "bar" };

// Unknown (type-safe alternative to any)
let unknownData: unknown = fetchDataFromAPI();
if (typeof unknownData === "string") {
  console.log(unknownData.toUpperCase()); // Type-safe after checking
}

// Void, null, undefined
function logTransaction(tx: Transaction): void {
  console.log(tx);
  // No return value
}

let nullableValue: string | null = null;
let optionalValue: string | undefined = undefined;

// Never - for functions that never return
function throwError(message: string): never {
  throw new Error(message);
}
```

### 2. Interfaces and Type Aliases

```typescript
// Interface - great for object shapes
interface User {
  id: string;
  email: string;
  balance: number;
  createdAt: Date;
  isVerified: boolean;
}

// Optional properties
interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  metadata?: Record<string, any>; // Optional
  processedAt?: Date;
}

// Readonly properties
interface Account {
  readonly id: string;
  readonly createdAt: Date;
  balance: number; // Can be modified
}

// Index signatures - for dynamic keys
interface TransactionMetadata {
  [key: string]: string | number | boolean;
}

const metadata: TransactionMetadata = {
  gameId: "slot-123",
  sessionId: "sess-456",
  jackpotEligible: true,
  multiplier: 2.5,
};

// Extending interfaces
interface AdminUser extends User {
  role: "admin" | "superadmin";
  permissions: string[];
}

// Type Aliases - more flexible
type ID = string | number;

type Result<T> = { success: true; data: T } | { success: false; error: string };

type TransactionResult = Result<Transaction>;

// Union types
type PaymentMethod = "credit_card" | "bank_transfer" | "crypto" | "e-wallet";

// Intersection types
type Timestamped = {
  createdAt: Date;
  updatedAt: Date;
};

type AuditLog = Transaction &
  Timestamped & {
    performedBy: string;
    ipAddress: string;
  };

// Function types
type TransactionProcessor = (tx: Transaction) => Promise<TransactionResult>;
type ValidationFunction = (value: any) => boolean;

// Discriminated Unions (Tagged Unions)
type ApiResponse<T> =
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: string };

function handleResponse<T>(response: ApiResponse<T>) {
  switch (response.status) {
    case "loading":
      console.log("Loading...");
      break;
    case "success":
      console.log("Data:", response.data);
      break;
    case "error":
      console.error("Error:", response.error);
      break;
  }
}
```

### 3. Generics

```typescript
// Generic function
function wrapInArray<T>(value: T): T[] {
  return [value];
}

const numbers = wrapInArray(42); // number[]
const strings = wrapInArray("hello"); // string[]

// Generic interface
interface Repository<T> {
  findById(id: string): Promise<T | null>;
  findAll(): Promise<T[]>;
  create(item: Omit<T, "id">): Promise<T>;
  update(id: string, item: Partial<T>): Promise<T>;
  delete(id: string): Promise<void>;
}

// Implementation for User repository
class UserRepository implements Repository<User> {
  async findById(id: string): Promise<User | null> {
    // Database query
    return null;
  }

  async findAll(): Promise<User[]> {
    // Database query
    return [];
  }

  async create(user: Omit<User, "id">): Promise<User> {
    // Create user
    const newUser: User = {
      id: generateId(),
      ...user,
    };
    return newUser;
  }

  async update(id: string, user: Partial<User>): Promise<User> {
    // Update user
    return {} as User;
  }

  async delete(id: string): Promise<void> {
    // Delete user
  }
}

function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

// Generic constraints
interface HasId {
  id: string;
}

function findById<T extends HasId>(items: T[], id: string): T | undefined {
  return items.find((item) => item.id === id);
}

// Multiple generic parameters
interface CacheEntry<K, V> {
  key: K;
  value: V;
  expiresAt: Date;
}

class Cache<K, V> {
  private entries = new Map<K, CacheEntry<K, V>>();

  set(key: K, value: V, ttl: number): void {
    const expiresAt = new Date(Date.now() + ttl * 1000);
    this.entries.set(key, { key, value, expiresAt });
  }

  get(key: K): V | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;

    if (entry.expiresAt < new Date()) {
      this.entries.delete(key);
      return undefined;
    }

    return entry.value;
  }
}

// Usage
const userCache = new Cache<string, User>();
userCache.set(
  "user1",
  {
    id: "user1",
    email: "test@test.com",
    balance: 1000,
    createdAt: new Date(),
    isVerified: true,
  },
  300
);
const user = userCache.get("user1");
```

---

## Advanced Types

### 1. Utility Types

```typescript
interface User {
  id: string;
  email: string;
  password: string;
  balance: number;
  isVerified: boolean;
  createdAt: Date;
}

// Partial - makes all properties optional
type PartialUser = Partial<User>;
function updateUser(id: string, updates: Partial<User>): void {
  // Can update any subset of properties
}

// Required - makes all properties required
type RequiredUser = Required<Partial<User>>;

// Readonly - makes all properties readonly
type ReadonlyUser = Readonly<User>;

// Pick - select specific properties
type UserCredentials = Pick<User, "email" | "password">;
// { email: string; password: string; }

// Omit - exclude specific properties
type UserPublicInfo = Omit<User, "password">;
// All User properties except password

type CreateUserDTO = Omit<User, "id" | "createdAt">;
// For creating new users without id and createdAt

// Record - construct object type with specific keys
type UserRole = "admin" | "user" | "moderator";
type RolePermissions = Record<UserRole, string[]>;

const permissions: RolePermissions = {
  admin: ["read", "write", "delete", "manage"],
  user: ["read"],
  moderator: ["read", "write"],
};

// Extract - extract types from union
type TransactionType = "deposit" | "withdrawal" | "bet" | "win";
type MoneyMovement = Extract<TransactionType, "deposit" | "withdrawal">;
// 'deposit' | 'withdrawal'

// Exclude - exclude types from union
type GameAction = Exclude<TransactionType, "deposit" | "withdrawal">;
// 'bet' | 'win'

// NonNullable - remove null and undefined
type MaybeString = string | null | undefined;
type DefinitelyString = NonNullable<MaybeString>; // string

// ReturnType - extract return type of function
function createTransaction(userId: string, amount: number) {
  return {
    id: generateId(),
    userId,
    amount,
    timestamp: new Date(),
  };
}

type Transaction = ReturnType<typeof createTransaction>;
// { id: string; userId: string; amount: number; timestamp: Date; }

// Parameters - extract parameter types
type TransactionParams = Parameters<typeof createTransaction>;
// [userId: string, amount: number]

// Awaited - unwrap Promise type
type AsyncUser = Promise<User>;
type UnwrappedUser = Awaited<AsyncUser>; // User
```

### 2. Conditional Types

```typescript
// Basic conditional type
type IsString<T> = T extends string ? true : false;

type A = IsString<string>; // true
type B = IsString<number>; // false

// Practical example - API response types
type ApiResponse<T> = T extends { error: string }
  ? { success: false; error: string }
  : { success: true; data: T };

// Extract array element type
type ElementType<T> = T extends (infer E)[] ? E : never;

type NumberArray = ElementType<number[]>; // number
type StringArray = ElementType<string[]>; // string

// Deep Partial - make nested objects optional
type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

interface GameSettings {
  audio: {
    volume: number;
    enabled: boolean;
  };
  graphics: {
    quality: "low" | "medium" | "high";
    fps: number;
  };
}

type PartialGameSettings = DeepPartial<GameSettings>;
// All nested properties are optional

// Function overloads with conditional types
function processValue<T extends string | number>(
  value: T
): T extends string ? string : number;

function processValue(value: string | number): string | number {
  if (typeof value === "string") {
    return value.toUpperCase();
  }
  return value * 2;
}

const strResult = processValue("hello"); // string
const numResult = processValue(42); // number
```

### 3. Mapped Types

```typescript
// Make all properties optional and nullable
type Nullable<T> = {
  [P in keyof T]: T[P] | null;
};

type NullableUser = Nullable<User>;
// All properties can be null

// Make all properties mutable (opposite of Readonly)
type Mutable<T> = {
  -readonly [P in keyof T]: T[P];
};

// Add prefix to all keys
type Prefixed<T, Prefix extends string> = {
  [P in keyof T as `${Prefix}${string & P}`]: T[P];
};

type PrefixedUser = Prefixed<User, "user_">;
// { user_id: string; user_email: string; etc... }

// Filter properties by type
type FilterByType<T, U> = {
  [P in keyof T as T[P] extends U ? P : never]: T[P];
};

type StringPropertiesOfUser = FilterByType<User, string>;
// Only string properties: { id: string; email: string; password: string; }

// Getters type - convert properties to getter functions
type Getters<T> = {
  [P in keyof T as `get${Capitalize<string & P>}`]: () => T[P];
};

type UserGetters = Getters<Pick<User, "email" | "balance">>;
// { getEmail: () => string; getBalance: () => number; }

// Real-world example: Event emitter with type safety
type EventMap = {
  "transaction:created": Transaction;
  "transaction:completed": Transaction;
  "transaction:failed": { transactionId: string; error: string };
  "user:login": { userId: string; timestamp: Date };
  "user:logout": { userId: string; timestamp: Date };
};

class TypedEventEmitter {
  private listeners = new Map<keyof EventMap, Set<Function>>();

  on<K extends keyof EventMap>(
    event: K,
    callback: (data: EventMap[K]) => void
  ): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  emit<K extends keyof EventMap>(event: K, data: EventMap[K]): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => callback(data));
    }
  }

  off<K extends keyof EventMap>(
    event: K,
    callback: (data: EventMap[K]) => void
  ): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.delete(callback);
    }
  }
}

// Usage - fully type-safe
const emitter = new TypedEventEmitter();

emitter.on("transaction:created", (tx) => {
  // tx is typed as Transaction
  console.log(`New transaction: ${tx.id}`);
});

emitter.on("user:login", (data) => {
  // data is typed as { userId: string; timestamp: Date }
  console.log(`User ${data.userId} logged in at ${data.timestamp}`);
});

// This would be a compile error:
// emitter.on('transaction:created', (data: string) => {}); // Error!
```

---

## Type Guards and Narrowing

```typescript
// typeof type guard
function processValue(value: string | number): string {
  if (typeof value === "string") {
    // TypeScript knows value is string here
    return value.toUpperCase();
  }
  // TypeScript knows value is number here
  return value.toFixed(2);
}

// instanceof type guard
class NetworkError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
  }
}

class ValidationError extends Error {
  constructor(public field: string, message: string) {
    super(message);
  }
}

function handleError(error: Error): void {
  if (error instanceof NetworkError) {
    console.log(`Network error ${error.statusCode}: ${error.message}`);
  } else if (error instanceof ValidationError) {
    console.log(`Validation error on ${error.field}: ${error.message}`);
  } else {
    console.log(`Unknown error: ${error.message}`);
  }
}

// Custom type guard (user-defined)
interface Fish {
  swim: () => void;
}

interface Bird {
  fly: () => void;
}

// Type predicate
function isFish(animal: Fish | Bird): animal is Fish {
  return (animal as Fish).swim !== undefined;
}

function move(animal: Fish | Bird) {
  if (isFish(animal)) {
    animal.swim(); // TypeScript knows it's Fish
  } else {
    animal.fly(); // TypeScript knows it's Bird
  }
}

// Real-world example: Transaction validation
interface DepositTransaction {
  type: "deposit";
  amount: number;
  paymentMethod: PaymentMethod;
}

interface WithdrawalTransaction {
  type: "withdrawal";
  amount: number;
  bankAccount: string;
}

interface BetTransaction {
  type: "bet";
  amount: number;
  gameId: string;
}

type AnyTransaction =
  | DepositTransaction
  | WithdrawalTransaction
  | BetTransaction;

function isDepositTransaction(tx: AnyTransaction): tx is DepositTransaction {
  return tx.type === "deposit";
}

function isWithdrawalTransaction(
  tx: AnyTransaction
): tx is WithdrawalTransaction {
  return tx.type === "withdrawal";
}

function processTransaction(tx: AnyTransaction): void {
  if (isDepositTransaction(tx)) {
    console.log(`Processing deposit of ${tx.amount} via ${tx.paymentMethod}`);
    // Access tx.paymentMethod safely
  } else if (isWithdrawalTransaction(tx)) {
    console.log(`Processing withdrawal of ${tx.amount} to ${tx.bankAccount}`);
    // Access tx.bankAccount safely
  } else {
    console.log(`Processing bet of ${tx.amount} on game ${tx.gameId}`);
    // Access tx.gameId safely
  }
}

// Assertion functions
function assertIsString(value: unknown): asserts value is string {
  if (typeof value !== "string") {
    throw new Error("Value must be a string");
  }
}

function processInput(input: unknown) {
  assertIsString(input);
  // TypeScript knows input is string after this line
  console.log(input.toUpperCase());
}

// Non-null assertion
function getUser(id: string): User | null {
  // Database query
  return null;
}

const user = getUser("user1");
// user is User | null

// If you're certain it's not null (use sparingly!)
const definitlyUser = user!; // Non-null assertion operator
console.log(definitlyUser.email);
```

---

## Decorators (Experimental)

```typescript
// Enable in tsconfig.json: "experimentalDecorators": true

// Class decorator
function Injectable(target: Function) {
  console.log(`Injectable: ${target.name}`);
}

// Method decorator
function Log(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
  const originalMethod = descriptor.value;

  descriptor.value = async function (...args: any[]) {
    console.log(`Calling ${propertyKey} with args:`, args);
    const start = Date.now();

    try {
      const result = await originalMethod.apply(this, args);
      console.log(`${propertyKey} completed in ${Date.now() - start}ms`);
      return result;
    } catch (error) {
      console.error(`${propertyKey} failed:`, error);
      throw error;
    }
  };

  return descriptor;
}

// Property decorator
function ValidateRange(min: number, max: number) {
  return function (target: any, propertyKey: string) {
    let value: number;

    const getter = () => value;
    const setter = (newValue: number) => {
      if (newValue < min || newValue > max) {
        throw new Error(`${propertyKey} must be between ${min} and ${max}`);
      }
      value = newValue;
    };

    Object.defineProperty(target, propertyKey, {
      get: getter,
      set: setter,
      enumerable: true,
      configurable: true,
    });
  };
}

// Parameter decorator
function Required(target: Object, propertyKey: string, parameterIndex: number) {
  console.log(`Parameter ${parameterIndex} of ${propertyKey} is required`);
}

// Usage
@Injectable
class TransactionService {
  @ValidateRange(0, 1000000)
  maxTransactionAmount: number = 100000;

  @Log
  async processTransaction(
    @Required userId: string,
    @Required amount: number
  ): Promise<Transaction> {
    // Process transaction
    return {
      id: generateId(),
      userId,
      amount,
      type: TransactionType.Deposit,
      status: TransactionStatus.Completed,
    };
  }

  @Log
  async validateBalance(userId: string, amount: number): Promise<boolean> {
    // Validate balance
    await new Promise((resolve) => setTimeout(resolve, 100));
    return true;
  }
}

// Real-world example: Caching decorator
function Cacheable(ttl: number) {
  const cache = new Map<string, { value: any; expiresAt: number }>();

  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const key = `${propertyKey}:${JSON.stringify(args)}`;
      const cached = cache.get(key);

      if (cached && cached.expiresAt > Date.now()) {
        console.log(`Cache hit for ${key}`);
        return cached.value;
      }

      const result = await originalMethod.apply(this, args);
      cache.set(key, {
        value: result,
        expiresAt: Date.now() + ttl * 1000,
      });

      return result;
    };

    return descriptor;
  };
}

class UserService {
  @Cacheable(60) // Cache for 60 seconds
  async getUserById(userId: string): Promise<User> {
    console.log("Fetching user from database...");
    // Simulate database query
    await new Promise((resolve) => setTimeout(resolve, 100));
    return {
      id: userId,
      email: "user@example.com",
      balance: 1000,
      createdAt: new Date(),
      isVerified: true,
      password: "hashed",
    };
  }
}
```

---

## Type-Safe Configuration

```typescript
// Environment variables with type safety
interface EnvironmentVariables {
  NODE_ENV: "development" | "production" | "test";
  PORT: number;
  DATABASE_URL: string;
  REDIS_URL: string;
  JWT_SECRET: string;
  API_KEY: string;
}

function getEnv(): EnvironmentVariables {
  const env = process.env as any;

  return {
    NODE_ENV: env.NODE_ENV || "development",
    PORT: parseInt(env.PORT || "3000", 10),
    DATABASE_URL: env.DATABASE_URL || "postgresql://localhost/casino",
    REDIS_URL: env.REDIS_URL || "redis://localhost:6379",
    JWT_SECRET: env.JWT_SECRET || "secret",
    API_KEY: env.API_KEY || "",
  };
}

const env = getEnv();
// env is fully typed

// Application configuration
interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  pool: {
    min: number;
    max: number;
  };
}

interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db: number;
}

interface AppConfig {
  environment: "development" | "production" | "test";
  port: number;
  database: DatabaseConfig;
  redis: RedisConfig;
  jwt: {
    secret: string;
    expiresIn: string;
  };
  rateLimit: {
    windowMs: number;
    max: number;
  };
}

const config: AppConfig = {
  environment: env.NODE_ENV,
  port: env.PORT,
  database: {
    host: "localhost",
    port: 5432,
    database: "casino_db",
    user: "postgres",
    password: "password",
    pool: {
      min: 2,
      max: 10,
    },
  },
  redis: {
    host: "localhost",
    port: 6379,
    db: 0,
  },
  jwt: {
    secret: env.JWT_SECRET,
    expiresIn: "7d",
  },
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
  },
};

export default config;
```

---

## Interview Questions

### Conceptual

1. **Q: What's the difference between `interface` and `type` in TypeScript?**

   - A: Interfaces can be extended and merged, making them ideal for object shapes and OOP patterns. Type aliases are more flexible, supporting unions, intersections, and complex type operations. Use interfaces for objects/classes, types for complex type compositions.

2. **Q: Explain `unknown` vs `any` and when to use each.**

   - A: `any` disables type checking entirely. `unknown` is type-safe and requires type checking before use. Always prefer `unknown` for truly unknown data (API responses, user input) and only use `any` when absolutely necessary for legacy code or complex type scenarios.

3. **Q: What are conditional types and provide a practical use case?**
   - A: Conditional types enable type-level logic: `T extends U ? X : Y`. Example: Creating a type-safe event emitter where event names map to specific payload types, ensuring compile-time safety for event handling.

### Practical

4. **Q: Design a type-safe repository pattern for database operations.**

   ```typescript
   interface Repository<T extends { id: string }> {
     findById(id: string): Promise<T | null>;
     findMany(filter: Partial<T>): Promise<T[]>;
     create(data: Omit<T, "id" | "createdAt" | "updatedAt">): Promise<T>;
     update(id: string, data: Partial<T>): Promise<T>;
     delete(id: string): Promise<void>;
   }
   ```

5. **Q: How would you ensure type safety for API responses with multiple error states?**

   ```typescript
   type ApiResult<T> =
     | { status: "success"; data: T }
     | { status: "error"; error: { code: string; message: string } }
     | {
         status: "validation_error";
         errors: Array<{ field: string; message: string }>;
       };

   // Forces exhaustive checking
   function handleResult<T>(result: ApiResult<T>) {
     switch (result.status) {
       case "success":
         return result.data;
       case "error":
         throw new Error(result.error.message);
       case "validation_error":
         return null;
     }
   }
   ```

---

## Best Practices

1. ✅ **Enable strict mode** in `tsconfig.json`
2. ✅ **Avoid `any`** - use `unknown` instead
3. ✅ **Use discriminated unions** for state management
4. ✅ **Leverage utility types** (`Partial`, `Pick`, `Omit`, etc.)
5. ✅ **Create type guards** for runtime type checking
6. ✅ **Use generics** for reusable, type-safe code
7. ✅ **Prefer interfaces** for object shapes
8. ✅ **Use const assertions** for literal types
9. ✅ **Document complex types** with JSDoc comments
10. ✅ **Keep types DRY** - extract and reuse common patterns

---

## tsconfig.json for Financial Systems

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitAny": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "sourceMap": true,
    "declaration": true,
    "removeComments": false
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.spec.ts"]
}
```

---

**Next:** [NestJS Framework](./03-nestjs.md)
