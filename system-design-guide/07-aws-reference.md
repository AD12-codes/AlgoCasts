# AWS Services Reference Guide

## Overview

This is a quick reference for AWS services relevant to system design. **Remember**: In interviews, focus on concepts and first principles, not specific AWS services. Use this as context only.

---

## Compute Services

### EC2 (Elastic Compute Cloud)
**What it is**: Virtual servers in the cloud

**Use cases**:
- Application servers
- Web servers
- Background workers
- Custom compute needs

**Key features**:
- Multiple instance types (compute, memory, storage optimized)
- Auto Scaling groups
- Elastic Load Balancing integration
- Spot instances for cost savings

**Capacity**:
- Small: t3.micro (2 vCPU, 1 GB RAM)
- Medium: m5.xlarge (4 vCPU, 16 GB RAM)
- Large: m5.24xlarge (96 vCPU, 384 GB RAM)

**When to use**: Need full control over OS and runtime

---

### Lambda
**What it is**: Serverless compute (run code without managing servers)

**Use cases**:
- Event-driven processing
- API backends
- Data transformation
- Scheduled tasks

**Key features**:
- Auto-scaling (0 to thousands of concurrent executions)
- Pay per invocation
- 15-minute max execution time
- Integrates with many AWS services

**Capacity**:
- Memory: 128 MB to 10 GB
- Concurrent executions: 1,000 (default, can increase)

**When to use**: Short-lived, stateless functions

---

### ECS/EKS (Container Services)
**What it is**: 
- ECS: AWS container orchestration
- EKS: Managed Kubernetes

**Use cases**:
- Microservices
- Containerized applications
- CI/CD pipelines

**Key features**:
- Auto-scaling
- Load balancing
- Service discovery
- Rolling updates

**When to use**: Containerized workloads, microservices

---

## Storage Services

### S3 (Simple Storage Service)
**What it is**: Object storage for any type of data

**Use cases**:
- Static website hosting
- Media storage (images, videos)
- Backup and archival
- Data lakes

**Key features**:
- 99.999999999% (11 nines) durability
- Unlimited storage
- Versioning
- Lifecycle policies
- Different storage classes (Standard, IA, Glacier)

**Capacity**:
- 5,500 GET requests/sec per prefix
- 3,500 PUT requests/sec per prefix
- No limit on total storage

**Consistency**: Strong consistency (as of 2020)

**When to use**: Storing files, media, backups

---

### EBS (Elastic Block Store)
**What it is**: Block storage for EC2 instances

**Use cases**:
- Database storage
- Application data
- Boot volumes

**Key features**:
- SSD and HDD options
- Snapshots for backup
- Encryption
- Up to 64 TB per volume

**When to use**: Persistent block storage for EC2

---

### EFS (Elastic File System)
**What it is**: Managed NFS file system

**Use cases**:
- Shared file storage
- Content management
- Web serving

**Key features**:
- Automatically scales
- Concurrent access from multiple instances
- Regional service

**When to use**: Need shared file system across instances

---

## Database Services

### RDS (Relational Database Service)
**What it is**: Managed relational databases

**Engines**: MySQL, PostgreSQL, MariaDB, Oracle, SQL Server, Aurora

**Use cases**:
- Transactional applications
- OLTP workloads
- Structured data

**Key features**:
- Automated backups
- Multi-AZ for high availability (synchronous replication)
- Read replicas (asynchronous replication)
- Automated patching

**Capacity**:
- Up to 64 TB storage
- Up to 15 read replicas
- ~1,000-5,000 queries/sec (depends on instance)

**Consistency**: Strong (within primary), eventual (read replicas)

**When to use**: Need relational database with ACID guarantees

---

### Aurora
**What it is**: AWS-built MySQL/PostgreSQL compatible database

**Use cases**:
- High-performance applications
- Need better performance than RDS
- Global applications

**Key features**:
- 5x faster than MySQL, 3x faster than PostgreSQL
- Up to 15 read replicas
- Global database (cross-region replication)
- Automatic storage scaling (up to 128 TB)
- < 30 second failover

**Capacity**:
- Up to 15 read replicas
- Storage auto-scales to 128 TB
- Higher throughput than RDS

**Consistency**: Strong within region, eventual cross-region

**When to use**: Need high-performance relational database

---

### DynamoDB
**What it is**: Managed NoSQL key-value/document database

**Use cases**:
- High-scale applications
- Gaming leaderboards
- Session storage
- IoT data

**Key features**:
- Single-digit millisecond latency
- Auto-scaling
- Global tables (multi-region)
- Streams for change data capture
- DynamoDB Accelerator (DAX) for caching

**Capacity**:
- Unlimited storage
- Unlimited throughput (with on-demand mode)
- Provisioned mode: Specify RCU/WCU

**Consistency**: 
- Eventual consistency (default)
- Strong consistency (optional)

**Partitioning**: Automatic hash-based partitioning

**When to use**: Need high-scale NoSQL, key-value access patterns

---

### ElastiCache
**What it is**: Managed in-memory cache

**Engines**: Redis, Memcached

**Use cases**:
- Caching database queries
- Session storage
- Real-time analytics
- Leaderboards

**Key features**:
- Sub-millisecond latency
- Redis: Persistence, replication, pub/sub
- Memcached: Simple, multi-threaded
- Cluster mode for sharding

**Capacity**:
- Up to 500 nodes per cluster
- Up to 6.1 TB per node

**When to use**: Need fast in-memory caching

---

## Networking & Content Delivery

### CloudFront
**What it is**: Content Delivery Network (CDN)

**Use cases**:
- Static content delivery
- Video streaming
- API acceleration
- DDoS protection

**Key features**:
- 400+ edge locations globally
- Integrates with S3, EC2, ALB
- Custom SSL certificates
- Real-time metrics

**Latency**: Typically < 50ms globally

**When to use**: Need global content delivery, reduce latency

---

### Route 53
**What it is**: DNS service

**Use cases**:
- Domain registration
- DNS routing
- Health checks
- Traffic management

**Key features**:
- Geo-routing
- Latency-based routing
- Weighted routing
- Failover routing

**When to use**: DNS management, traffic routing

---

### VPC (Virtual Private Cloud)
**What it is**: Isolated network in AWS

**Use cases**:
- Network isolation
- Security
- Hybrid cloud

**Key features**:
- Subnets (public/private)
- Security groups
- Network ACLs
- VPN/Direct Connect

**When to use**: Need network isolation and security

---

### Elastic Load Balancing

#### ALB (Application Load Balancer)
**What it is**: Layer 7 (HTTP/HTTPS) load balancer

**Use cases**:
- Web applications
- Microservices
- Container-based apps

**Key features**:
- Path-based routing
- Host-based routing
- WebSocket support
- HTTP/2 support

**When to use**: HTTP/HTTPS traffic, need advanced routing

#### NLB (Network Load Balancer)
**What it is**: Layer 4 (TCP/UDP) load balancer

**Use cases**:
- High-performance applications
- Static IP requirements
- Non-HTTP protocols

**Key features**:
- Ultra-low latency
- Millions of requests/sec
- Static IP addresses
- Preserve source IP

**When to use**: Need extreme performance, TCP/UDP traffic

---

## Messaging & Queuing

### SQS (Simple Queue Service)
**What it is**: Managed message queue

**Use cases**:
- Decouple microservices
- Async processing
- Job queues
- Buffering requests

**Key features**:
- Standard queue (at-least-once delivery, best-effort ordering)
- FIFO queue (exactly-once delivery, strict ordering)
- Dead letter queues
- Long polling

**Capacity**:
- Unlimited messages
- Message size: up to 256 KB
- Retention: up to 14 days

**When to use**: Need reliable message queuing

---

### SNS (Simple Notification Service)
**What it is**: Pub/sub messaging

**Use cases**:
- Fan-out messages
- Push notifications
- Email/SMS notifications
- Event-driven architectures

**Key features**:
- Multiple subscribers per topic
- Message filtering
- Mobile push notifications
- Email/SMS delivery

**When to use**: Need pub/sub, fan-out to multiple subscribers

---

### Kinesis
**What it is**: Real-time data streaming

**Use cases**:
- Log aggregation
- Real-time analytics
- IoT data ingestion
- Clickstream analysis

**Key features**:
- Real-time processing
- Replay capability
- Multiple consumers
- Kinesis Data Firehose (load to S3, Redshift)

**Capacity**:
- 1 MB/sec write per shard
- 2 MB/sec read per shard
- Scale by adding shards

**When to use**: Need real-time streaming data processing

---

### EventBridge
**What it is**: Serverless event bus

**Use cases**:
- Event-driven architectures
- SaaS integration
- Scheduled events
- Cross-account events

**Key features**:
- Event filtering
- Event transformation
- Schema registry
- Archive and replay

**When to use**: Event-driven microservices

---

## Analytics & Big Data

### Redshift
**What it is**: Data warehouse

**Use cases**:
- OLAP queries
- Business intelligence
- Data analytics
- Historical data analysis

**Key features**:
- Columnar storage
- Massively parallel processing
- Petabyte scale
- Integration with BI tools

**When to use**: Need data warehouse for analytics

---

### EMR (Elastic MapReduce)
**What it is**: Managed Hadoop/Spark

**Use cases**:
- Big data processing
- Machine learning
- Log analysis
- ETL jobs

**When to use**: Need Hadoop/Spark for big data

---

### Athena
**What it is**: Serverless SQL queries on S3

**Use cases**:
- Ad-hoc queries
- Log analysis
- Data exploration

**Key features**:
- No infrastructure
- Pay per query
- Standard SQL
- Integrates with QuickSight

**When to use**: Need to query data in S3 without infrastructure

---

## Monitoring & Management

### CloudWatch
**What it is**: Monitoring and observability

**Use cases**:
- Metrics collection
- Log aggregation
- Alarms and notifications
- Dashboards

**Key features**:
- Built-in metrics for AWS services
- Custom metrics
- Log Insights for querying
- Alarms for auto-scaling

**When to use**: Monitor AWS resources and applications

---

### X-Ray
**What it is**: Distributed tracing

**Use cases**:
- Debug microservices
- Performance analysis
- Identify bottlenecks

**Key features**:
- End-to-end request tracing
- Service map
- Latency analysis

**When to use**: Debug distributed applications

---

## Security & Identity

### IAM (Identity and Access Management)
**What it is**: Access control

**Use cases**:
- User management
- Service permissions
- Cross-account access

**Key features**:
- Fine-grained permissions
- Roles for services
- MFA support

**When to use**: Control access to AWS resources

---

### Secrets Manager
**What it is**: Secrets storage

**Use cases**:
- Database credentials
- API keys
- Certificates

**Key features**:
- Automatic rotation
- Encryption at rest
- Audit logging

**When to use**: Store sensitive credentials

---

## Common Architecture Patterns

### Pattern 1: Web Application
```
Users → Route 53 → CloudFront → ALB → ECS/EC2
                                      ↓
                                ElastiCache
                                      ↓
                                    Aurora
```

### Pattern 2: Serverless API
```
Users → API Gateway → Lambda → DynamoDB
                             → S3
```

### Pattern 3: Data Processing Pipeline
```
Data Sources → Kinesis → Lambda → S3
                                → DynamoDB
                                → Redshift
```

### Pattern 4: Microservices
```
Users → ALB → ECS (Service Mesh)
            ↓
          SQS/SNS
            ↓
          Lambda Workers
            ↓
          DynamoDB/RDS
```

---

## Cost Optimization Tips

1. **Use appropriate instance types**: Don't over-provision
2. **Leverage auto-scaling**: Scale down during low traffic
3. **Use spot instances**: For fault-tolerant workloads
4. **S3 lifecycle policies**: Move old data to cheaper storage
5. **Reserved instances**: For predictable workloads
6. **CloudFront**: Reduce data transfer costs
7. **DynamoDB on-demand**: For unpredictable traffic

---

## Summary

**Remember**: 
- These services are **implementations** of concepts
- In interviews, explain the **concept first**, then mention AWS service as example
- Focus on **why** you choose a service, not just **what** it does

**Example**:
```
Bad: "I'll use DynamoDB"

Good: "I need a NoSQL database that can handle high write throughput
with single-digit millisecond latency. I'll use a key-value store with
automatic partitioning. AWS DynamoDB is an example of such a service."
```
