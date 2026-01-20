# Engineering Concepts Guide

Essential engineering concepts, architectures, and technologies explained simply.

---

## Table of Contents

1. [Network & Web](#network--web)
2. [Security](#security)
3. [Infrastructure](#infrastructure)
4. [Architecture](#architecture)
5. [Principles & Patterns](#principles--patterns)
6. [Scalability](#scalability)

---

## Network & Web

### HTTP vs HTTPS

**HTTP (HyperText Transfer Protocol)**
- Protocol for transferring data on the web
- Request-response model (client → server → response)
- Methods: GET, POST, PUT, DELETE, PATCH
- Stateless (each request independent)

**HTTPS (HTTP Secure)**
- HTTP + TLS/SSL encryption
- Encrypts data between client and server
- Verifies server identity with certificates

**Benefits:**
- Data protection from eavesdropping
- Authentication and trust
- SEO boost
- Required for modern web APIs

---

### DNS (Domain Name System)

**What it is:** Translates domain names (google.com) to IP addresses (142.250.185.46)

**How it works:**
1. Browser queries DNS resolver
2. Resolver checks cache → root server → TLD server → authoritative server
3. Returns IP address
4. Browser connects to IP

**Record Types:**
- **A**: Domain → IPv4
- **AAAA**: Domain → IPv6
- **CNAME**: Domain alias
- **MX**: Mail servers
- **TXT**: Text data

**Benefits:**
- Human-friendly URLs
- Easy server changes
- Load balancing
- Geographic routing

---

### REST APIs

**What it is:** Architectural style using HTTP methods for CRUD operations

**Principles:**
- Stateless
- Client-Server separation
- Cacheable
- Uniform interface

**HTTP Methods:**
```
GET    /api/users       → Retrieve all
GET    /api/users/123   → Retrieve one
POST   /api/users       → Create
PUT    /api/users/123   → Update
DELETE /api/users/123   → Delete
```

**Benefits:**
- Simple and intuitive
- Platform independent
- Scalable (stateless)
- Cacheable

---

### WebSockets

**What it is:** Full-duplex, real-time communication over single TCP connection

**HTTP vs WebSocket:**
- HTTP: Request-response, client initiates
- WebSocket: Bidirectional, persistent

**Benefits:**
- Real-time updates
- Lower latency
- Efficient (no repeated headers)

**Use Cases:** Chat, live scores, stock tickers, gaming

---

## Security

### Authentication & Authorization

**Authentication:** Who are you? (Login)
**Authorization:** What can you do? (Permissions)

**Methods:**

**1. Session-Based**
- Server stores session, sends cookie to client
- Stateful

**2. Token-Based (JWT)**
- Self-contained tokens
- Stateless, scalable

**3. OAuth 2.0**
- Third-party auth ("Login with Google")

**4. Multi-Factor (MFA)**
- Password + phone/email code

---

### JWT (JSON Web Tokens)

**Structure:** `header.payload.signature`

**Components:**
1. Header: Algorithm and type
2. Payload: User data (claims)
3. Signature: Verifies integrity

**Benefits:**
- Stateless (no session storage)
- Scalable
- Self-contained
- Cross-domain

**Best Practices:**
- Short expiration
- HTTPS only
- httpOnly cookies
- Validate signature

---

### Common Vulnerabilities

**1. SQL Injection**
- Malicious SQL in queries
- Prevention: Parameterized queries, ORMs

**2. XSS (Cross-Site Scripting)**
- Injecting malicious scripts
- Prevention: Sanitize input, escape output, CSP

**3. CSRF (Cross-Site Request Forgery)**
- Tricks user into unwanted actions
- Prevention: CSRF tokens, SameSite cookies

**4. CORS (Cross-Origin Resource Sharing)**
- Controls cross-domain requests
- Prevents unauthorized access

---

### Encryption

**Symmetric:** Same key encrypt/decrypt (AES)
- Fast, for data at rest

**Asymmetric:** Public/private keys (RSA)
- Secure, for communication

**Hashing:** One-way function (bcrypt, SHA-256)
- For passwords

**Benefits:** Data protection, compliance, secure communication

---

## Infrastructure

### Load Balancer

**What it is:** Distributes traffic across multiple servers

**Algorithms:**
- Round Robin: Equal distribution
- Least Connections: Least busy server
- IP Hash: Same client → same server

**Benefits:**
- High availability
- Scalability
- No single point of failure
- Zero-downtime maintenance
- SSL termination

---

### Reverse Proxy

**What it is:** Server that forwards requests to backend servers

**Features:**
- Load balancing
- Caching
- SSL termination
- Compression
- Security

**Example:** NGINX, HAProxy

---

### CDN (Content Delivery Network)

**What it is:** Geographically distributed servers delivering content from nearest location

**How it works:**
1. User requests content
2. CDN routes to nearest server
3. Returns cached content or fetches from origin

**Benefits:**
- Faster load times
- Reduced bandwidth
- DDoS protection
- Handles traffic spikes

**Use Cases:** Static assets, videos, downloads

---

### Docker

**What it is:** Platform for running applications in containers

**Container vs VM:**
- Container: Shares OS, lightweight (MB), fast
- VM: Full OS, heavy (GB), slow

**Components:**
- **Image:** Blueprint (read-only)
- **Container:** Running instance
- **Dockerfile:** Build instructions
- **Registry:** Image storage (Docker Hub)

**Benefits:**
- Consistency across environments
- Isolation
- Portability
- Fast startup
- Easy scaling
- Version control

**Example Dockerfile:**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

---

### Kubernetes (K8s)

**What it is:** Orchestration platform for managing containers at scale

**Key Concepts:**
- **Pod:** Group of containers
- **Service:** Stable endpoint
- **Deployment:** Manages replicas
- **Ingress:** HTTP routing
- **ConfigMap:** Configuration
- **Secret:** Sensitive data

**Benefits:**
- Auto-scaling
- Self-healing (restarts failures)
- Load balancing
- Rolling updates
- Zero-downtime deploys
- Multi-cloud support

**When to use:**
- Multiple microservices
- Need auto-scaling
- High availability required
- Large applications

---

### CI/CD

**Continuous Integration:** Frequent code merges + automated tests

**Continuous Deployment:** Automatic production deploys

**Pipeline:**
1. Code commit
2. Build
3. Test
4. Deploy to staging
5. Deploy to production

**Benefits:**
- Faster releases
- Better quality
- Reduced errors
- Quick fixes

**Tools:** GitHub Actions, GitLab CI, Jenkins, CircleCI

---

## Architecture

### Monolithic

**What it is:** Single unified application

**Benefits:**
- Simple to develop
- Easy to test
- Better performance (no network calls)

**Drawbacks:**
- Hard to scale
- Tight coupling
- Technology lock-in

**When to use:** Small teams, simple apps, MVPs

---

### Microservices

**What it is:** Application split into small independent services

**Structure:**
```
API Gateway
├── User Service
├── Product Service
├── Order Service
└── Payment Service
```

**Benefits:**
- Scale independently
- Technology flexibility
- Resilient (isolated failures)
- Faster deployment
- Team autonomy

**Drawbacks:**
- Complex infrastructure
- Network latency
- Data consistency challenges

**When to use:** Large apps, multiple teams, need independent scaling

---

### Serverless

**What it is:** Run code without managing servers (AWS Lambda, Cloud Functions)

**How it works:**
1. Write function
2. Upload to cloud
3. Configure trigger
4. Pay per execution

**Benefits:**
- No server management
- Auto-scaling
- Cost-effective (pay per use)
- Fast deployment

**Drawbacks:**
- Cold start latency
- Vendor lock-in
- Time limits

**Use Cases:** APIs, image processing, scheduled tasks, webhooks

---

### Hexagonal Architecture (Ports & Adapters)

**What it is:** Separates business logic from external concerns

**Structure:**
```
Core (Business Logic)
  ↕ Ports (Interfaces)
Adapters (REST, DB, Queue)
```

**Benefits:**
- Testable (mock adapters)
- Flexible (swap implementations)
- Business logic isolated
- Technology agnostic

**Example:**
```javascript
// Port (Interface)
class UserRepository {
  save(user) {}
  findById(id) {}
}

// Adapter (Implementation)
class MongoUserRepository extends UserRepository {
  save(user) { return MongoDB.insert(user); }
  findById(id) { return MongoDB.findOne(id); }
}

// Core (Business Logic)
class CreateUser {
  constructor(repository) {
    this.repo = repository;
  }
  execute(data) {
    const user = new User(data);
    return this.repo.save(user);
  }
}
```

---

### Event-Driven Architecture

**What it is:** Components communicate via events

**Components:**
- Producers: Generate events
- Event Bus: Routes events
- Consumers: React to events

**Benefits:**
- Loose coupling
- Scalability
- Real-time processing

**Example:**
```javascript
// Producer
orderService.emit('order:created', order);

// Consumers
emailService.on('order:created', sendEmail);
inventoryService.on('order:created', updateStock);
analyticsService.on('order:created', trackSale);
```

---

## Principles & Patterns

### SOLID Principles

**S - Single Responsibility**
- Class has one reason to change
- One responsibility only

**O - Open/Closed**
- Open for extension, closed for modification
- Add features without changing existing code

**L - Liskov Substitution**
- Subtypes must be substitutable for base types

**I - Interface Segregation**
- Don't force clients to depend on unused methods
- Many specific interfaces > one general

**D - Dependency Inversion**
- Depend on abstractions, not concrete implementations
- Use dependency injection

---

### Other Principles

**DRY (Don't Repeat Yourself)**
- Avoid code duplication
- Single source of truth

**KISS (Keep It Simple, Stupid)**
- Simplicity over complexity
- Easy to understand

**YAGNI (You Aren't Gonna Need It)**
- Don't implement until needed
- Avoid over-engineering

---

### Design Patterns

**1. Singleton**
- Single instance globally
- Use: DB connections, config

```javascript
class Database {
  constructor() {
    if (Database.instance) return Database.instance;
    Database.instance = this;
  }
}
```

**2. Factory**
- Create objects without specifying exact class

```javascript
class UserFactory {
  create(type) {
    if (type === 'admin') return new Admin();
    return new User();
  }
}
```

**3. Observer**
- Notify subscribers of changes

```javascript
class Subject {
  subscribe(observer) { this.observers.push(observer); }
  notify(data) { this.observers.forEach(o => o.update(data)); }
}
```

**4. Strategy**
- Select algorithm at runtime

```javascript
class PaymentProcessor {
  constructor(strategy) { this.strategy = strategy; }
  process(amount) { return this.strategy.pay(amount); }
}
```

**5. Repository**
- Abstraction over data access

```javascript
class UserRepository {
  async findById(id) { return db.users.findOne(id); }
  async save(user) { return db.users.insert(user); }
}
```

**6. Middleware (Chain of Responsibility)**
- Process request through chain

```javascript
app.use(auth);
app.use(logging);
app.use(validation);
```

---

## Scalability

### Horizontal vs Vertical Scaling

**Vertical (Scale Up):**
- Add more power (CPU, RAM) to existing server
- Pros: Simple
- Cons: Hardware limits, downtime

**Horizontal (Scale Out):**
- Add more servers
- Pros: No limits, better availability
- Cons: Complex, data consistency

---

### Caching Strategies

**1. Cache-Aside (Lazy Loading)**
- Check cache → if miss, fetch from DB → store in cache

**2. Write-Through**
- Write to cache and DB simultaneously

**3. Write-Back**
- Write to cache, async write to DB

**Levels:**
- Browser cache
- CDN cache
- Application cache (Redis, Memcached)
- Database cache

**Benefits:**
- Faster response
- Reduced load
- Better scalability

---

### Database Strategies

**1. Replication**
- Master-slave: Master writes, slaves read
- Benefits: Read scalability, backup

**2. Sharding**
- Split data across multiple databases
- Benefits: Write scalability, storage

**3. Partitioning**
- Split table into smaller pieces
- Horizontal: By rows (date ranges)
- Vertical: By columns (frequently accessed)

**4. Indexing**
- Speed up queries
- Trade-off: Slower writes

---

### Message Queues

**What it is:** Async communication between services

**How it works:**
1. Producer sends message to queue
2. Queue stores message
3. Consumer processes when ready

**Benefits:**
- Decoupling
- Load leveling
- Reliability (retry logic)
- Scalability

**Use Cases:**
- Email sending
- Image processing
- Order processing
- Notifications

**Tools:** RabbitMQ, Apache Kafka, AWS SQS

---

### Rate Limiting

**What it is:** Limit number of requests per time window

**Algorithms:**
- **Token Bucket:** Tokens refill at rate, request consumes token
- **Leaky Bucket:** Fixed rate processing
- **Fixed Window:** Count requests per time window
- **Sliding Window:** More accurate than fixed

**Benefits:**
- Prevent abuse
- Protect from DDoS
- Ensure fair usage
- Cost control

---

## Summary

### Key Takeaways

**Network:**
- HTTPS for security
- DNS for name resolution
- REST for APIs
- WebSockets for real-time

**Security:**
- Always encrypt (TLS, hashing)
- Prevent XSS, SQL injection, CSRF
- Use JWT for stateless auth
- Implement rate limiting

**Infrastructure:**
- Docker for consistency
- Kubernetes for orchestration
- Load balancers for availability
- CDN for performance

**Architecture:**
- Monolithic for simple apps
- Microservices for scale
- Hexagonal for testability
- Event-driven for loose coupling

**Principles:**
- SOLID for maintainability
- DRY for code reuse
- KISS for simplicity
- Design patterns for common problems

**Scalability:**
- Horizontal > Vertical
- Cache aggressively
- Use message queues
- Shard databases when needed

---

**Remember:** Choose the right tool for the job. Simple solutions for simple problems. Complex solutions only when necessary.
