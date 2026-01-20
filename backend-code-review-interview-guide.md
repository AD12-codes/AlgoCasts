# Backend Code Review Interview Guide

## Overview

This guide helps you conduct effective code review interviews for backend positions using Node.js/TypeScript on HackerRank.

---

## Interview Structure

### Time Allocation (60 min typical)

- **5 min**: Introduction and context gathering
- **40 min**: Code review and discussion
- **10 min**: Candidate questions and scenario discussion
- **5 min**: Wrap-up

---

## Code Review Framework

### 1. First Pass: High-Level Assessment

- [ ] **Architecture**: Does the code follow logical separation of concerns?
- [ ] **Readability**: Is the code self-documenting and easy to understand?
- [ ] **File organization**: Proper module structure and naming conventions
- [ ] **Overall design patterns**: MVC, Repository, Service Layer, etc.

### 2. Deep Dive: Technical Review

#### **JavaScript/TypeScript Specifics**

**Type Safety (TypeScript)**

```typescript
// ❌ Bad: Using 'any' excessively
function processData(data: any): any {
  return data.value;
}

// ✅ Good: Proper typing
interface UserData {
  id: string;
  value: number;
}

function processData(data: UserData): number {
  return data.value;
}
```

**Check for:**

- [ ] Appropriate use of `interface` vs `type`
- [ ] Avoiding `any` type (use `unknown` when needed)
- [ ] Proper use of generics
- [ ] Union types and type guards
- [ ] Strict null checks handling

**Modern JavaScript/TypeScript Features**

```typescript
// ❌ Bad: var and old syntax
var items = [];
for (var i = 0; i < data.length; i++) {
  items.push(data[i]);
}

// ✅ Good: const/let and modern syntax
const items = data.map((item) => item);
```

**Check for:**

- [ ] Using `const`/`let` instead of `var`
- [ ] Arrow functions appropriately
- [ ] Destructuring for cleaner code
- [ ] Template literals instead of string concatenation
- [ ] Optional chaining (`?.`) and nullish coalescing (`??`)
- [ ] Spread operators for immutability

---

#### **Async/Await and Promise Handling**

**Critical Areas:**

```typescript
// ❌ Bad: Unhandled promise rejections
async function fetchUser(id: string) {
  const user = await db.query(`SELECT * FROM users WHERE id = ${id}`);
  return user;
}

// ✅ Good: Proper error handling
async function fetchUser(id: string): Promise<User> {
  try {
    const user = await db.query("SELECT * FROM users WHERE id = $1", [id]);
    if (!user) {
      throw new Error("User not found");
    }
    return user;
  } catch (error) {
    logger.error("Error fetching user:", error);
    throw new DatabaseError("Failed to fetch user");
  }
}
```

**Check for:**

- [ ] **Error handling**: Every `await` should be wrapped in try-catch or have `.catch()`
- [ ] **Promise.all** for parallel operations (not sequential awaits)
- [ ] **Avoiding callback hell**: Proper use of async/await
- [ ] **No floating promises**: All promises are awaited or handled
- [ ] **Race conditions**: Proper handling of concurrent requests

```typescript
// ❌ Bad: Sequential awaits (slow)
const user = await fetchUser(id);
const posts = await fetchPosts(id);
const comments = await fetchComments(id);

// ✅ Good: Parallel execution
const [user, posts, comments] = await Promise.all([
  fetchUser(id),
  fetchPosts(id),
  fetchComments(id),
]);
```

---

#### **Node.js Specific Concerns**

**Event Loop and Blocking Code**

```typescript
// ❌ Bad: Blocking operation
function processLargeFile(file: string) {
  const data = fs.readFileSync(file); // Blocks event loop
  return JSON.parse(data.toString());
}

// ✅ Good: Non-blocking
async function processLargeFile(file: string) {
  const data = await fs.promises.readFile(file, "utf-8");
  return JSON.parse(data);
}
```

**Check for:**

- [ ] No synchronous file operations (`readFileSync`, `writeFileSync`)
- [ ] Proper stream handling for large data
- [ ] CPU-intensive tasks moved to worker threads
- [ ] Memory leaks (event listeners, unclosed connections)

**Environment and Configuration**

```typescript
// ❌ Bad: Hardcoded values
const dbUrl = "postgresql://localhost:5432/mydb";

// ✅ Good: Environment variables with validation
const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  throw new Error("DATABASE_URL is required");
}
```

**Check for:**

- [ ] Environment variables for configuration
- [ ] Secrets not hardcoded
- [ ] Proper use of `.env` files
- [ ] Configuration validation at startup

---

#### **Express.js and REST API Design**

**Middleware and Error Handling**

```typescript
// ❌ Bad: No error handling
app.get("/users/:id", async (req, res) => {
  const user = await userService.getUser(req.params.id);
  res.json(user);
});

// ✅ Good: Proper error handling
app.get("/users/:id", async (req, res, next) => {
  try {
    const userId = req.params.id;

    // Validation
    if (!isValidUUID(userId)) {
      return res.status(400).json({ error: "Invalid user ID format" });
    }

    const user = await userService.getUser(userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user);
  } catch (error) {
    next(error); // Pass to error middleware
  }
});

// Error middleware
app.use((err, req, res, next) => {
  logger.error(err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});
```

**Check for:**

- [ ] **Proper HTTP status codes**: 200, 201, 400, 401, 403, 404, 500, etc.
- [ ] **Input validation**: Request body, params, query validation
- [ ] **Error middleware**: Centralized error handling
- [ ] **Middleware order**: Correct sequence (body-parser, auth, routes, error)
- [ ] **Route organization**: Separate route files, controller pattern

**REST API Best Practices**

```typescript
// ❌ Bad: Inconsistent API design
app.get('/getUser/:id', ...);
app.post('/user/create', ...);
app.post('/updateUser', ...);

// ✅ Good: RESTful design
app.get('/api/v1/users/:id', ...);      // Get user
app.post('/api/v1/users', ...);         // Create user
app.put('/api/v1/users/:id', ...);      // Update user
app.delete('/api/v1/users/:id', ...);   // Delete user
```

**Check for:**

- [ ] RESTful naming conventions
- [ ] Proper HTTP verbs (GET, POST, PUT, PATCH, DELETE)
- [ ] API versioning (`/api/v1/...`)
- [ ] Consistent response format
- [ ] Pagination for list endpoints
- [ ] Rate limiting consideration

---

#### **Security Concerns**

**Critical Security Checks**

```typescript
// ❌ Bad: SQL Injection vulnerability
const query = `SELECT * FROM users WHERE email = '${email}'`;

// ✅ Good: Parameterized queries
const query = "SELECT * FROM users WHERE email = $1";
const result = await db.query(query, [email]);
```

**Check for:**

- [ ] **SQL Injection**: Use parameterized queries
- [ ] **XSS**: Input sanitization and output encoding
- [ ] **Authentication**: JWT validation, session management
- [ ] **Authorization**: Role-based access control (RBAC)
- [ ] **CORS**: Proper configuration
- [ ] **Helmet.js**: Security headers
- [ ] **Rate limiting**: Prevent abuse
- [ ] **Input validation**: Never trust user input
- [ ] **Secrets management**: No hardcoded credentials
- [ ] **Dependencies**: Check for vulnerable packages

```typescript
// ✅ Good: Input validation
import Joi from "joi";

const userSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  age: Joi.number().integer().min(0).max(150),
});

const { error, value } = userSchema.validate(req.body);
if (error) {
  return res.status(400).json({ error: error.details[0].message });
}
```

---

#### **Data Structures and Algorithms**

**Appropriate Data Structure Usage**

```typescript
// ❌ Bad: Using array for lookups
const users = []; // O(n) lookup
const user = users.find((u) => u.id === userId);

// ✅ Good: Using Map for O(1) lookups
const users = new Map<string, User>();
const user = users.get(userId);
```

**Check for:**

- [ ] **Map/Set** for fast lookups instead of arrays
- [ ] **Proper algorithm complexity**: Avoiding O(n²) when possible
- [ ] **Memory efficiency**: Not loading entire dataset in memory
- [ ] **Caching strategies**: Redis, in-memory cache
- [ ] **Data validation**: Schema validation (Joi, Zod, class-validator)

---

#### **Database Interactions**

**ORM/Query Builder Usage**

```typescript
// ❌ Bad: N+1 query problem
const users = await User.findAll();
for (const user of users) {
  const posts = await Post.findAll({ where: { userId: user.id } });
  user.posts = posts;
}

// ✅ Good: Eager loading
const users = await User.findAll({
  include: [{ model: Post }],
});
```

**Check for:**

- [ ] **N+1 queries**: Use eager loading/joins
- [ ] **Connection pooling**: Proper pool size configuration
- [ ] **Transactions**: ACID compliance for related operations
- [ ] **Indexes**: Efficient querying
- [ ] **Migration scripts**: Version-controlled schema changes
- [ ] **Connection handling**: Proper cleanup and error handling

```typescript
// ✅ Good: Transaction handling
const transaction = await sequelize.transaction();
try {
  await User.create(userData, { transaction });
  await Account.create(accountData, { transaction });
  await transaction.commit();
} catch (error) {
  await transaction.rollback();
  throw error;
}
```

---

#### **Design Patterns**

**Common Patterns to Look For:**

**1. Dependency Injection**

```typescript
// ❌ Bad: Tight coupling
class UserService {
  private db = new Database(); // Hard dependency

  async getUser(id: string) {
    return this.db.query("...");
  }
}

// ✅ Good: Dependency injection
class UserService {
  constructor(private db: IDatabase) {}

  async getUser(id: string) {
    return this.db.query("...");
  }
}
```

**2. Repository Pattern**

```typescript
// ✅ Good: Abstraction over data layer
interface IUserRepository {
  findById(id: string): Promise<User | null>;
  create(user: CreateUserDto): Promise<User>;
  update(id: string, user: UpdateUserDto): Promise<User>;
  delete(id: string): Promise<void>;
}

class UserRepository implements IUserRepository {
  // Implementation
}
```

**3. Service Layer Pattern**

```typescript
// ✅ Good: Business logic separation
class UserService {
  constructor(
    private userRepo: IUserRepository,
    private emailService: IEmailService
  ) {}

  async createUser(data: CreateUserDto): Promise<User> {
    // Validation
    // Business logic
    const user = await this.userRepo.create(data);
    await this.emailService.sendWelcomeEmail(user.email);
    return user;
  }
}
```

**Check for:**

- [ ] Single Responsibility Principle (SRP)
- [ ] Separation of concerns (routes, controllers, services, repositories)
- [ ] Factory pattern for object creation
- [ ] Singleton pattern (use carefully)
- [ ] Middleware pattern in Express
- [ ] Observer pattern for events

---

#### **Error Handling and Logging**

```typescript
// ✅ Good: Custom error classes
class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 404);
  }
}

class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}
```

**Check for:**

- [ ] **Custom error classes**: Structured error handling
- [ ] **Proper logging**: Winston, Pino, or similar
- [ ] **Log levels**: debug, info, warn, error
- [ ] **Sensitive data**: Not logging passwords, tokens
- [ ] **Error monitoring**: Sentry, New Relic integration
- [ ] **Stack traces**: Preserved in production logs

---

#### **Testing Considerations**

**Check if code is testable:**

```typescript
// ❌ Bad: Hard to test
class UserService {
  async createUser(data: any) {
    const db = new Database();
    const user = await db.insert(data);
    const email = new EmailService();
    await email.send(user.email, "Welcome!");
    return user;
  }
}

// ✅ Good: Easy to test with mocks
class UserService {
  constructor(private db: IDatabase, private emailService: IEmailService) {}

  async createUser(data: CreateUserDto): Promise<User> {
    const user = await this.db.insert(data);
    await this.emailService.send(user.email, "Welcome!");
    return user;
  }
}
```

**Check for:**

- [ ] **Pure functions**: No side effects where possible
- [ ] **Dependency injection**: Allows mocking
- [ ] **Test coverage**: Critical paths covered
- [ ] **Unit tests**: Testing individual functions
- [ ] **Integration tests**: API endpoint testing
- [ ] **Test structure**: Arrange-Act-Assert (AAA)

---

## Edge Cases Checklist

### Input Validation

- [ ] **Null/undefined**: Handle missing values
- [ ] **Empty strings/arrays/objects**: Check for emptiness
- [ ] **Type coercion**: Strict equality (`===`)
- [ ] **Number limits**: MIN_SAFE_INTEGER, MAX_SAFE_INTEGER
- [ ] **String length**: Max length validation
- [ ] **Special characters**: Sanitization
- [ ] **Unicode**: Proper handling

### Async Edge Cases

- [ ] **Timeout scenarios**: Request timeouts
- [ ] **Retry logic**: Exponential backoff
- [ ] **Idempotency**: Safe to retry operations
- [ ] **Concurrent requests**: Race conditions
- [ ] **Partial failures**: Handling in batch operations

### Database Edge Cases

- [ ] **Duplicate entries**: Unique constraint handling
- [ ] **Deadlocks**: Transaction isolation
- [ ] **Large datasets**: Pagination, streaming
- [ ] **Connection failures**: Retry and fallback

### API Edge Cases

- [ ] **Large payloads**: Request size limits
- [ ] **Malformed JSON**: Parse error handling
- [ ] **Missing headers**: Authentication tokens
- [ ] **Rate limiting**: Too many requests

---

## Performance Considerations

**Check for:**

- [ ] **Caching**: Redis, in-memory cache for frequent queries
- [ ] **Database indexing**: Queries use indexes
- [ ] **Query optimization**: Avoid SELECT \*, use projections
- [ ] **Connection pooling**: Reuse connections
- [ ] **Lazy loading**: Load data when needed
- [ ] **Compression**: Gzip response compression
- [ ] **CDN usage**: Static assets delivery
- [ ] **Memory leaks**: Event listener cleanup, closure issues
- [ ] **CPU profiling**: Identify bottlenecks

```typescript
// ✅ Good: Caching example
class UserService {
  private cache = new Map<string, User>();

  async getUser(id: string): Promise<User> {
    // Check cache first
    const cached = this.cache.get(id);
    if (cached) return cached;

    // Fetch from DB
    const user = await this.userRepo.findById(id);

    // Cache for 5 minutes
    this.cache.set(id, user);
    setTimeout(() => this.cache.delete(id), 5 * 60 * 1000);

    return user;
  }
}
```

---

## Common Anti-Patterns

### ❌ Anti-Patterns to Flag

**1. Callback Hell**

```typescript
// ❌ Bad
getUserById(id, (err, user) => {
  if (err) {
    /* handle */
  }
  getPosts(user.id, (err, posts) => {
    if (err) {
      /* handle */
    }
    getComments(posts[0].id, (err, comments) => {
      // ...
    });
  });
});
```

**2. God Objects/Classes**

```typescript
// ❌ Bad: Doing too much
class UserManager {
  createUser() {}
  updateUser() {}
  deleteUser() {}
  sendEmail() {}
  processPayment() {}
  generateReport() {}
  // ... 50 more methods
}
```

**3. Magic Numbers/Strings**

```typescript
// ❌ Bad
if (user.status === 1) {
  /* ... */
}

// ✅ Good
enum UserStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  SUSPENDED = "suspended",
}

if (user.status === UserStatus.ACTIVE) {
  /* ... */
}
```

**4. Ignoring Errors**

```typescript
// ❌ Bad
try {
  await riskyOperation();
} catch (err) {
  // Silence error
}

// ✅ Good
try {
  await riskyOperation();
} catch (err) {
  logger.error("Risky operation failed:", err);
  throw new OperationError("Failed to complete operation");
}
```

**5. Not Using TypeScript Features**

```typescript
// ❌ Bad
function processUser(user: any) {
  return user.name;
}

// ✅ Good
interface User {
  id: string;
  name: string;
  email: string;
}

function processUser(user: User): string {
  return user.name;
}
```

---

## Code Quality Metrics

### Readability Checklist

- [ ] **Naming**: Clear, descriptive variable/function names
- [ ] **Function length**: Ideally < 50 lines
- [ ] **Nesting depth**: Max 3-4 levels
- [ ] **Comments**: Explain "why", not "what"
- [ ] **Consistency**: Naming conventions, formatting
- [ ] **DRY principle**: Don't Repeat Yourself

### Maintainability

- [ ] **Modularity**: Small, focused modules
- [ ] **Low coupling**: Minimal dependencies between modules
- [ ] **High cohesion**: Related functionality grouped
- [ ] **Documentation**: README, API docs, JSDoc
- [ ] **Version control**: Meaningful commit messages

---

## Interview Execution Tips

### Opening Questions

1. "Walk me through the architecture of this code"
2. "What was the main requirement this code addresses?"
3. "What concerns do you have about this implementation?"

### During Review

- **Start positive**: Acknowledge good practices first
- **Ask questions**: "Why did you choose this approach?"
- **Discuss alternatives**: "Have you considered using X instead?"
- **Prioritize issues**: Critical (security) > Major (bugs) > Minor (style)
- **Be specific**: Point to exact lines, explain the issue
- **Collaborate**: "How would you refactor this?"

### Red Flags

- No error handling
- Hardcoded secrets
- SQL injection vulnerabilities
- No input validation
- Blocking operations in Node.js
- Callback hell
- Excessive use of `any` in TypeScript

### Green Flags

- Comprehensive error handling
- Proper async/await usage
- Input validation
- Separation of concerns
- Type safety
- Security best practices
- Clean, readable code

### Discussion Topics

1. **Scalability**: "How would this handle 10x traffic?"
2. **Testing**: "How would you test this function?"
3. **Refactoring**: "If you had more time, what would you improve?"
4. **Trade-offs**: "What compromises did you make and why?"

---

## Pre-Interview Preparation

### Key Concepts to Review

**JavaScript/TypeScript**

- Event loop and microtasks
- Closures and scope
- Promises, async/await
- Prototypal inheritance
- `this` keyword context
- TypeScript generics and utility types

**Node.js**

- Non-blocking I/O
- Streams and buffers
- Event emitters
- Cluster and worker threads
- CommonJS vs ES modules
- Package.json scripts and dependencies

**Express.js**

- Middleware architecture
- Request/response cycle
- Route parameters and query strings
- Error handling middleware
- Static file serving

**REST API**

- HTTP methods and status codes
- RESTful principles
- API versioning strategies
- Authentication (JWT, OAuth)
- Rate limiting

**Database**

- ACID properties
- Indexing strategies
- Query optimization
- ORM patterns (Sequelize, TypeORM, Prisma)
- Connection pooling

**Security**

- OWASP Top 10
- JWT best practices
- Password hashing (bcrypt)
- CORS and CSRF
- Input sanitization

**Testing**

- Jest, Mocha, Chai
- Supertest for API testing
- Mocking and stubbing
- Test coverage

---

## Sample Evaluation Rubric

| Criteria         | Weight | Notes                              |
| ---------------- | ------ | ---------------------------------- |
| Code Correctness | 25%    | Does it work? Logic errors?        |
| Security         | 20%    | Vulnerabilities? Input validation? |
| Error Handling   | 15%    | Proper try-catch? Edge cases?      |
| Code Quality     | 15%    | Readability? DRY? SOLID?           |
| Performance      | 10%    | Efficient algorithms? N+1 queries? |
| TypeScript Usage | 10%    | Proper typing? Avoiding `any`?     |
| Testing          | 5%     | Testable code?                     |

---

## Quick Reference: Common Issues

### Async/Await

```typescript
// ❌ Forgetting to await
const user = userService.getUser(id); // Returns Promise!

// ✅ Proper await
const user = await userService.getUser(id);
```

### Array Operations

```typescript
// ❌ Mutating original array
array.sort();
array.push(item);

// ✅ Immutable operations
const sorted = [...array].sort();
const withItem = [...array, item];
```

### Environment Variables

```typescript
// ❌ No validation
const port = process.env.PORT;

// ✅ With validation and defaults
const port = parseInt(process.env.PORT || "3000", 10);
if (isNaN(port)) {
  throw new Error("PORT must be a number");
}
```

### TypeScript Types

```typescript
// ❌ Using any
function process(data: any) {}

// ✅ Proper typing
interface ProcessData {
  id: string;
  value: number;
}
function process(data: ProcessData) {}
```

---

## Additional Resources

### Documentation

- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [MDN JavaScript Reference](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

### Tools

- ESLint with TypeScript
- Prettier for formatting
- Husky for git hooks
- SonarQube for code quality
- npm audit for security

---

## Final Checklist

Before completing the review:

- [ ] Discussed at least 3 major issues
- [ ] Asked about testing approach
- [ ] Evaluated security concerns
- [ ] Assessed scalability considerations
- [ ] Gave constructive feedback
- [ ] Allowed candidate to explain decisions
- [ ] Discussed potential improvements

**Remember**: The goal is to assess problem-solving, code quality awareness, and communication skills, not to find every tiny issue.

Good luck with your interview! 🚀
