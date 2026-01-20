# API Design: REST, GraphQL, Protocol Buffers, FlatBuffers

## RESTful API Design

### Principles

```typescript
// Resource-based URLs
GET    /api/users              // List users
GET    /api/users/:id          // Get specific user
POST   /api/users              // Create user
PUT    /api/users/:id          // Update entire user
PATCH  /api/users/:id          // Partial update
DELETE /api/users/:id          // Delete user

// Nested resources
GET    /api/users/:id/transactions
POST   /api/users/:id/transactions
GET    /api/users/:id/transactions/:txId

// HTTP Status Codes
200 OK                  // Successful GET, PUT, PATCH
201 Created             // Successful POST
204 No Content          // Successful DELETE
400 Bad Request         // Invalid input
401 Unauthorized        // Not authenticated
403 Forbidden           // Authenticated but not authorized
404 Not Found           // Resource doesn't exist
409 Conflict            // Duplicate or conflict
422 Unprocessable       // Validation errors
500 Internal Error      // Server error
503 Service Unavailable // Temporary downtime
```

### Implementation with Express

```typescript
import express, { Request, Response } from 'express';

const app = express();
app.use(express.json());

// Standardized response format
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

// Transaction routes
app.get('/api/transactions', async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, userId, status } = req.query;

    const transactions = await getTransactions({
      page: Number(page),
      limit: Number(limit),
      userId: userId as string,
      status: status as string
    });

    const response: ApiResponse<any[]> = {
      success: true,
      data: transactions.items,
      metadata: {
        page: Number(page),
        limit: Number(limit),
        total: transactions.total
      }
    };

    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch transactions'
      }
    });
  }
});

app.post('/api/transactions', async (req: Request, res: Response) => {
  try {
    // Validation
    const { userId, amount, type } = req.body;

    if (!userId || !amount || !type) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Missing required fields',
          details: {
            required: ['userId', 'amount', 'type']
          }
        }
      });
    }

    const transaction = await createTransaction(req.body);

    res.status(201).json({
      success: true,
      data: transaction
    });
  } catch (error) {
    if (error.message.includes('Insufficient funds')) {
      return res.status(422).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_FUNDS',
          message: error.message
        }
      });
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to create transaction'
      }
    });
  }
});

// Versioning
app.use('/api/v1', v1Routes);
app.use('/api/v2', v2Routes);

// Rate limiting
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: 'Too many requests'
});

app.use('/api/', limiter);

// CORS
import cors from 'cors';

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(','),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
}));
```

### HATEOAS (Hypermedia)

```typescript
interface TransactionResponse {
  id: string;
  amount: number;
  status: string;
  _links: {
    self: { href: string };
    user: { href: string };
    cancel?: { href: string; method: string };
    approve?: { href: string; method: string };
  };
}

app.get('/api/transactions/:id', async (req, res) => {
  const transaction = await getTransaction(req.params.id);

  const response: TransactionResponse = {
    ...transaction,
    _links: {
      self: { href: `/api/transactions/${transaction.id}` },
      user: { href: `/api/users/${transaction.userId}` }
    }
  };

  // Add action links based on state
  if (transaction.status === 'pending') {
    response._links.cancel = {
      href: `/api/transactions/${transaction.id}/cancel`,
      method: 'POST'
    };
    response._links.approve = {
      href: `/api/transactions/${transaction.id}/approve`,
      method: 'POST'
    };
  }

  res.json(response);
});
```

---

## GraphQL

### Schema Definition

```graphql
# schema.graphql

type User {
  id: ID!
  email: String!
  username: String!
  balance: Float!
  transactions(limit: Int, offset: Int): TransactionConnection!
  createdAt: DateTime!
}

type Transaction {
  id: ID!
  user: User!
  amount: Float!
  type: TransactionType!
  status: TransactionStatus!
  createdAt: DateTime!
  processedAt: DateTime
}

enum TransactionType {
  DEPOSIT
  WITHDRAWAL
  BET
  WIN
  REFUND
}

enum TransactionStatus {
  PENDING
  COMPLETED
  FAILED
}

type TransactionConnection {
  edges: [TransactionEdge!]!
  pageInfo: PageInfo!
  totalCount: Int!
}

type TransactionEdge {
  node: Transaction!
  cursor: String!
}

type PageInfo {
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
  startCursor: String
  endCursor: String
}

# Queries
type Query {
  user(id: ID!): User
  users(limit: Int, offset: Int): [User!]!
  transaction(id: ID!): Transaction
  transactions(
    userId: ID
    type: TransactionType
    status: TransactionStatus
    limit: Int
    offset: Int
  ): TransactionConnection!
}

# Mutations
type Mutation {
  createTransaction(input: CreateTransactionInput!): Transaction!
  updateTransaction(id: ID!, input: UpdateTransactionInput!): Transaction!
  cancelTransaction(id: ID!): Transaction!
}

input CreateTransactionInput {
  userId: ID!
  amount: Float!
  type: TransactionType!
}

input UpdateTransactionInput {
  status: TransactionStatus
}

# Subscriptions
type Subscription {
  transactionCreated(userId: ID!): Transaction!
  transactionStatusChanged(transactionId: ID!): Transaction!
}
```

### Resolvers Implementation

```typescript
import { ApolloServer } from '@apollo/server';
import { makeExecutableSchema } from '@graphql-tools/schema';

const resolvers = {
  Query: {
    user: async (_, { id }, context) => {
      return context.dataSources.userAPI.getUser(id);
    },

    transactions: async (_, { userId, type, status, limit = 50, offset = 0 }, context) => {
      const result = await context.dataSources.transactionAPI.getTransactions({
        userId,
        type,
        status,
        limit,
        offset
      });

      return {
        edges: result.items.map((tx, index) => ({
          node: tx,
          cursor: Buffer.from(`${offset + index}`).toString('base64')
        })),
        pageInfo: {
          hasNextPage: result.items.length === limit,
          hasPreviousPage: offset > 0,
          startCursor: result.items.length > 0 
            ? Buffer.from(`${offset}`).toString('base64') 
            : null,
          endCursor: result.items.length > 0 
            ? Buffer.from(`${offset + result.items.length - 1}`).toString('base64')
            : null
        },
        totalCount: result.total
      };
    }
  },

  Mutation: {
    createTransaction: async (_, { input }, context) => {
      // Check authentication
      if (!context.user) {
        throw new Error('Unauthorized');
      }

      // Validate
      if (input.amount <= 0) {
        throw new Error('Amount must be positive');
      }

      return context.dataSources.transactionAPI.createTransaction(input);
    },

    cancelTransaction: async (_, { id }, context) => {
      if (!context.user) {
        throw new Error('Unauthorized');
      }

      const transaction = await context.dataSources.transactionAPI.getTransaction(id);

      if (transaction.userId !== context.user.id) {
        throw new Error('Forbidden');
      }

      if (transaction.status !== 'PENDING') {
        throw new Error('Cannot cancel non-pending transaction');
      }

      return context.dataSources.transactionAPI.updateTransaction(id, {
        status: 'FAILED'
      });
    }
  },

  Subscription: {
    transactionCreated: {
      subscribe: (_, { userId }, context) => {
        return context.pubsub.asyncIterator([`TRANSACTION_CREATED_${userId}`]);
      }
    },

    transactionStatusChanged: {
      subscribe: (_, { transactionId }, context) => {
        return context.pubsub.asyncIterator([`TRANSACTION_STATUS_${transactionId}`]);
      }
    }
  },

  // Field resolvers
  User: {
    transactions: async (user, { limit, offset }, context) => {
      return context.dataSources.transactionAPI.getTransactions({
        userId: user.id,
        limit,
        offset
      });
    }
  },

  Transaction: {
    user: async (transaction, _, context) => {
      return context.dataSources.userAPI.getUser(transaction.userId);
    }
  }
};

// DataLoader for N+1 problem
import DataLoader from 'dataloader';

class UserAPI {
  private userLoader: DataLoader<string, User>;

  constructor(private pool: any) {
    this.userLoader = new DataLoader(async (ids: readonly string[]) => {
      const result = await this.pool.query(
        'SELECT * FROM users WHERE id = ANY($1)',
        [ids]
      );

      const userMap = new Map(result.rows.map(user => [user.id, user]));
      return ids.map(id => userMap.get(id) || null);
    });
  }

  async getUser(id: string): Promise<User> {
    return this.userLoader.load(id);
  }
}

// Server setup
const schema = makeExecutableSchema({ typeDefs, resolvers });

const server = new ApolloServer({
  schema,
  context: ({ req }) => ({
    user: req.user,
    dataSources: {
      userAPI: new UserAPI(pool),
      transactionAPI: new TransactionAPI(pool)
    },
    pubsub: new PubSub()
  })
});
```

---

## Protocol Buffers (Protobuf)

### Schema Definition

```protobuf
// transaction.proto
syntax = "proto3";

package casino;

enum TransactionType {
  DEPOSIT = 0;
  WITHDRAWAL = 1;
  BET = 2;
  WIN = 3;
  REFUND = 4;
}

enum TransactionStatus {
  PENDING = 0;
  COMPLETED = 1;
  FAILED = 2;
}

message Transaction {
  string id = 1;
  string user_id = 2;
  double amount = 3;
  TransactionType type = 4;
  TransactionStatus status = 5;
  int64 created_at = 6;
  int64 processed_at = 7;
}

message CreateTransactionRequest {
  string user_id = 1;
  double amount = 2;
  TransactionType type = 3;
}

message CreateTransactionResponse {
  Transaction transaction = 1;
  string error = 2;
}

message GetTransactionRequest {
  string id = 1;
}

message ListTransactionsRequest {
  string user_id = 1;
  TransactionType type = 2;
  int32 limit = 3;
  int32 offset = 4;
}

message ListTransactionsResponse {
  repeated Transaction transactions = 1;
  int32 total = 2;
}

service TransactionService {
  rpc CreateTransaction(CreateTransactionRequest) returns (CreateTransactionResponse);
  rpc GetTransaction(GetTransactionRequest) returns (Transaction);
  rpc ListTransactions(ListTransactionsRequest) returns (ListTransactionsResponse);
  rpc StreamTransactions(ListTransactionsRequest) returns (stream Transaction);
}
```

### TypeScript Implementation

```bash
# Generate TypeScript code
npm install -D protobufjs @types/protobufjs
npx pbjs -t static-module -w commonjs -o transaction.js transaction.proto
npx pbts -o transaction.d.ts transaction.js
```

```typescript
import { casino } from './transaction';

// Create message
const transaction = casino.Transaction.create({
  id: 'tx-123',
  user_id: 'user-1',
  amount: 100.50,
  type: casino.TransactionType.DEPOSIT,
  status: casino.TransactionStatus.PENDING,
  created_at: Date.now()
});

// Encode to binary
const buffer = casino.Transaction.encode(transaction).finish();

// Send over network (much smaller than JSON)
console.log('Buffer size:', buffer.length);

// Decode
const decoded = casino.Transaction.decode(buffer);
console.log('Decoded:', decoded);

// Verify
const error = casino.Transaction.verify(transaction);
if (error) {
  console.error('Validation error:', error);
}
```

---

## FlatBuffers

### Schema Definition

```fbs
// transaction.fbs
namespace Casino;

enum TransactionType:byte {
  Deposit = 0,
  Withdrawal = 1,
  Bet = 2,
  Win = 3,
  Refund = 4
}

enum TransactionStatus:byte {
  Pending = 0,
  Completed = 1,
  Failed = 2
}

table Transaction {
  id:string (required);
  user_id:string (required);
  amount:double;
  type:TransactionType;
  status:TransactionStatus;
  created_at:long;
  processed_at:long;
}

table TransactionList {
  transactions:[Transaction];
  total:int;
}

root_type Transaction;
```

### Usage

```bash
# Compile schema
flatc --ts transaction.fbs
```

```typescript
import { flatbuffers } from 'flatbuffers';
import { Casino } from './transaction_generated';

// Create FlatBuffer
const builder = new flatbuffers.Builder(1024);

// Create strings (must be created before table)
const id = builder.createString('tx-123');
const userId = builder.createString('user-1');

// Build transaction
Casino.Transaction.startTransaction(builder);
Casino.Transaction.addId(builder, id);
Casino.Transaction.addUserId(builder, userId);
Casino.Transaction.addAmount(builder, 100.50);
Casino.Transaction.addType(builder, Casino.TransactionType.Deposit);
Casino.Transaction.addStatus(builder, Casino.TransactionStatus.Pending);
Casino.Transaction.addCreatedAt(builder, BigInt(Date.now()));
const transaction = Casino.Transaction.endTransaction(builder);

builder.finish(transaction);

// Get buffer (zero-copy access!)
const buffer = builder.asUint8Array();

// Parse (no deserialization needed!)
const parsed = Casino.Transaction.getRootAsTransaction(
  new flatbuffers.ByteBuffer(buffer)
);

console.log('Amount:', parsed.amount());
console.log('Type:', parsed.type());
// Direct access without deserialization!
```

---

## Comparison

| Feature | REST | GraphQL | Protobuf | FlatBuffers |
|---------|------|---------|----------|-------------|
| **Data Format** | JSON | JSON | Binary | Binary |
| **Schema** | Optional (OpenAPI) | Required | Required | Required |
| **Type Safety** | No | Yes | Yes | Yes |
| **Size** | Large | Large | Small | Smallest |
| **Speed** | Slow | Slow | Fast | Fastest |
| **Learning Curve** | Easy | Medium | Medium | Hard |
| **Browser Support** | Excellent | Excellent | Good | Limited |
| **Tooling** | Excellent | Excellent | Good | Limited |
| **Versioning** | URL-based | Field deprecation | Forward/backward compat | Strict |
| **Use Case** | Public APIs | Complex queries | Microservices | High-performance |

---

## Interview Questions

**Q: When to use GraphQL over REST?**
- Complex, nested data requirements
- Multiple clients with different needs
- Reduce over/under-fetching
- Rapid prototyping
NOT for: Simple CRUD, public APIs, caching important

**Q: Advantages of Protobuf over JSON?**
- Smaller payload (50-70% reduction)
- Faster serialization/deserialization
- Strong typing
- Schema evolution support
- Language-agnostic

**Q: What is the N+1 problem in GraphQL?**
- Fetching list then individual items
- Causes multiple database queries
- Solution: DataLoader for batching and caching

**Q: REST vs gRPC (Protobuf)?**
- REST: Human-readable, browser-friendly, public APIs
- gRPC: High performance, microservices, type-safe contracts

---

**References:**
- [GraphQL Best Practices](https://graphql.org/learn/best-practices/)
- [Protocol Buffers Guide](https://developers.google.com/protocol-buffers)

**Next:** [Testing Strategies](./14-testing.md)
