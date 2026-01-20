# Multiple - Node.js Developer Interview Guide

## Company Overview
**Multiple** (https://themultiple.com) is an iGaming service provider specializing in empowering iGaming operators with cutting-edge technology and comprehensive services including Gaming Services, Casino Marketing, Sportsbook Operations, Data & BI, VIP Management, and more.

## Position: Node.js Developer (Casino/Financial Systems)

This comprehensive guide covers all topics required for the Node.js Developer position at Multiple, focusing on backend services for high-volume financial transactions in the iGaming industry.

---

## 🎯 **START HERE!**

### **Step 1: Read Concepts First** 📖
👉 **[00-READ-ME-FIRST.md](./00-READ-ME-FIRST.md)** - Complete conceptual overview in plain English

This explains **what** each technology is, **why** it matters, and **when** to use it - without overwhelming you with code.

### **Step 2: Study Detailed Guides with Code** 💻
After understanding the concepts, dive into the numbered guides (01, 02, 03...) for detailed code examples and implementations.

### **Step 3: Practice Interview Questions** 🎤
Each guide ends with interview questions and answers.

---

## 📚 Study Guide Structure

### 1. Backend Fundamentals
- [Node.js Backend Development](./01-nodejs-backend.md)
- [TypeScript Fundamentals](./02-typescript.md)
- [NestJS Framework](./03-nestjs.md)

### 2. Databases & Caching
- [PostgreSQL Deep Dive](./04-postgresql.md)
- [Redis Caching Strategies](./05-redis.md)
- [Query Optimization](./06-query-optimization.md)

### 3. Message Queuing Systems
- [RabbitMQ](./07-rabbitmq.md)
- [Apache Kafka](./08-kafka.md)
- [Message Queue Comparison](./09-mq-comparison.md)

### 4. Software Architecture Patterns
- [Domain-Driven Design (DDD)](./10-ddd.md)
- [Hexagonal Architecture](./11-hexagonal-architecture.md)
- [Clean Architecture](./12-clean-architecture.md)
- [CQRS Pattern](./13-cqrs.md)
- [Event-Driven Architecture](./14-event-driven.md)

### 5. Query Builders & ORMs
- [Kysely Query Builder](./15-kysely.md)
- [Knex.js](./16-knex.md)

### 6. Schema Validation
- [Schema Validation Overview](./17-schema-validation.md)
- [Zod](./18-zod.md)
- [Ajv & TypeBox](./19-ajv-typebox.md)

### 7. API Design & Protocols
- [RESTful API Design](./20-rest-api.md)
- [GraphQL](./21-graphql.md)
- [Protocol Buffers & FlatBuffers](./22-protobuf-flatbuffer.md)

### 8. Testing Strategies
- [Unit Testing](./23-unit-testing.md)
- [End-to-End Testing](./24-e2e-testing.md)

### 9. Tooling & DevOps
- [Package Managers (npm, pnpm, yarn)](./25-package-managers.md)
- [Monorepo Management (NX, pnpm workspaces)](./26-monorepo.md)
- [Docker & Containerization](./27-docker.md)
- [Version Control Best Practices](./28-git.md)

### 10. Development Methodologies
- [Agile & Scrum](./29-agile-scrum.md)
- [Code Review Best Practices](./30-code-review.md)

### 11. Security & Performance
- [Security Best Practices](./31-security.md)
- [Performance Optimization](./32-performance.md)

### 12. iGaming Industry Specifics
- [Financial Transaction Systems](./33-financial-transactions.md)
- [iGaming Concepts & Challenges](./34-igaming-concepts.md)

---

## 🔗 Reference to Existing Materials

### From Interview Guide
- [Data Structures Part 1](../interview-guide/01-DATA-STRUCTURES-PART1.md)
- [Data Structures Part 2](../interview-guide/01-DATA-STRUCTURES-PART2.md)
- [Algorithms & Patterns Part 1](../interview-guide/02-ALGORITHMS-PATTERNS-PART1.md)
- [Algorithms & Patterns Part 2](../interview-guide/02-ALGORITHMS-PATTERNS-PART2.md)

### From System Design Guide
- [CAP Theorem](../system-design-guide/01a-cap-theorem.md)
- [Consistency Models](../system-design-guide/01b-consistency-models.md)
- [Scaling Patterns](../system-design-guide/01c-scaling-patterns.md)
- [Replication Strategies](../system-design-guide/01d-replication-strategies.md)
- [Partitioning & Sharding](../system-design-guide/01e-partitioning-sharding.md)
- [Data Modeling](../system-design-guide/03-data-modeling.md)
- [Scalability & Reliability](../system-design-guide/04-scalability-reliability.md)
- [Capacity Estimation](../system-design-guide/05-capacity-estimation.md)
- [Rate Limiter](../system-design-guide/11-rate-limiter-single-server.md)

---

## 🎯 Key Responsibilities Mapping

| Responsibility | Related Topics |
|---------------|----------------|
| Backend services with Node.js | 01, 02, 03 |
| Database solutions (MariaDB/Postgres) | 04, 06, 15, 16 |
| Queuing systems (RabbitMQ, Kafka) | 07, 08, 09 |
| High-volume financial transactions | 33, 34 |
| Code reviews & security | 30, 31 |
| Performance optimization | 06, 32 |
| Software development methodologies | 29 |
| Containerization (Docker) | 27 |
| Architecture patterns | 10-14 |
| Testing | 23, 24 |

---

## 📝 Study Strategy

1. **Week 1**: Backend Fundamentals (Topics 1-3)
2. **Week 2**: Databases & Message Queues (Topics 4-9)
3. **Week 3**: Architecture Patterns (Topics 10-14)
4. **Week 4**: Query Builders, Validation & APIs (Topics 15-22)
5. **Week 5**: Testing, Tooling & DevOps (Topics 23-28)
6. **Week 6**: Methodologies, Security & iGaming (Topics 29-34)

---

## 🔥 High Priority Topics

Based on the job requirements, focus extra attention on:

1. **RabbitMQ & Kafka** - Critical for transaction processing
2. **PostgreSQL** - Primary database with complex query optimization
3. **NestJS** - Primary framework
4. **DDD & Hexagonal Architecture** - Key architectural patterns
5. **Event-Driven Architecture** - Essential for financial systems
6. **Docker** - Containerization requirement
7. **Performance & Security** - High-volume transaction handling

---

## 💡 Practical Exercises

Each topic guide includes:
- ✅ Conceptual explanations
- 💻 Code examples in TypeScript/Node.js
- 🎯 Real-world use cases for iGaming/financial systems
- 🧪 Hands-on exercises
- ❓ Interview questions

---

## 🗃️ Sample Database Schema

All PostgreSQL examples use the [pagila-schema-jsonb.sql](../pagila-schema-jsonb.sql) for consistency and hands-on practice.

---

**Good luck with your interview preparation! 🚀**
