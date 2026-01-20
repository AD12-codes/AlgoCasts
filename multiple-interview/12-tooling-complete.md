# Development Tooling: Package Managers, Monorepo, Docker

## Package Managers (npm, pnpm, yarn)

### npm (Node Package Manager)

```bash
# Initialize project
npm init -y

# Install dependencies
npm install express typescript @types/node

# Install dev dependencies
npm install --save-dev jest @types/jest

# Install globally
npm install -g typescript

# Update packages
npm update

# Check for outdated packages
npm outdated

# Security audit
npm audit
npm audit fix

# Scripts in package.json
{
  "scripts": {
    "start": "node dist/index.js",
    "dev": "nodemon src/index.ts",
    "build": "tsc",
    "test": "jest",
    "test:watch": "jest --watch",
    "lint": "eslint src/**/*.ts"
  }
}
```

### pnpm (Performant npm)

**Advantages:**
- Fast installation (hard links, content-addressable store)
- Efficient disk space usage (single copy of each version)
- Strict dependency resolution (no phantom dependencies)

```bash
# Install pnpm
npm install -g pnpm

# Initialize
pnpm init

# Install dependencies (3x faster than npm)
pnpm install

# Add dependency
pnpm add express

# Workspace support (monorepo)
# pnpm-workspace.yaml
packages:
  - 'packages/*'
  - 'apps/*'

# Install all workspace dependencies
pnpm install -r

# Run script in specific workspace
pnpm --filter @myapp/api run dev
```

### Yarn

```bash
# Install yarn
npm install -g yarn

# Initialize
yarn init

# Install dependencies
yarn install
yarn add express
yarn add --dev jest

# Workspace support
# package.json
{
  "workspaces": [
    "packages/*",
    "apps/*"
  ]
}

# Run workspace command
yarn workspace @myapp/api run dev

# Yarn 2+ (Berry) - Zero-Installs
.yarnrc.yml:
  yarnPath: .yarn/releases/yarn-3.6.0.cjs
  nodeLinker: pnp
```

---

## Monorepo Management

### NX (Extensible Build Framework)

```bash
# Create NX workspace
npx create-nx-workspace@latest myapp

# Add applications
nx g @nx/node:application api
nx g @nx/react:application web

# Add libraries
nx g @nx/node:library shared-types --directory=libs
nx g @nx/node:library transaction-service --directory=libs

# Project structure
myapp/
  apps/
    api/
    web/
  libs/
    shared-types/
    transaction-service/
  nx.json
  package.json
```

**NX Configuration:**

```json
// nx.json
{
  "tasksRunnerOptions": {
    "default": {
      "runner": "nx/tasks-runners/default",
      "options": {
        "cacheableOperations": ["build", "test", "lint"],
        "parallel": 3
      }
    }
  },
  "targetDefaults": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["{projectRoot}/dist"]
    }
  }
}

// project.json (in each app/lib)
{
  "name": "api",
  "targets": {
    "build": {
      "executor": "@nx/webpack:webpack",
      "outputs": ["{options.outputPath}"],
      "options": {
        "outputPath": "dist/apps/api"
      }
    },
    "serve": {
      "executor": "@nx/node:node",
      "options": {
        "buildTarget": "api:build"
      }
    },
    "test": {
      "executor": "@nx/jest:jest"
    }
  }
}
```

**Usage:**

```bash
# Build specific project
nx build api

# Build with dependencies
nx build api --with-deps

# Run tests
nx test api
nx test --all

# Lint
nx lint api

# Run affected (only changed projects)
nx affected:test
nx affected:build
nx affected:lint

# Dependency graph
nx graph

# Run parallel tasks
nx run-many --target=test --projects=api,web --parallel=2
```

### pnpm Workspaces

```yaml
# pnpm-workspace.yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

```json
// package.json (root)
{
  "name": "monorepo",
  "private": true,
  "scripts": {
    "dev": "pnpm --parallel --filter './apps/*' run dev",
    "build": "pnpm --filter './apps/*' run build",
    "test": "pnpm --recursive run test"
  }
}

// apps/api/package.json
{
  "name": "@myapp/api",
  "dependencies": {
    "@myapp/shared": "workspace:*",
    "express": "^4.18.2"
  }
}

// packages/shared/package.json
{
  "name": "@myapp/shared",
  "main": "dist/index.js",
  "types": "dist/index.d.ts"
}
```

**Commands:**

```bash
# Install dependencies for all workspaces
pnpm install

# Add dependency to specific workspace
pnpm --filter @myapp/api add express

# Run script in all workspaces
pnpm --recursive run build

# Run script in specific workspace
pnpm --filter @myapp/api run dev

# Run script in parallel
pnpm --parallel --filter './apps/*' run dev
```

---

## Docker & Containerization

### Basic Dockerfile

```dockerfile
# Multi-stage build for Node.js
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Production stage
FROM node:18-alpine AS production

WORKDIR /app

# Copy only necessary files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

USER nodejs

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

### Docker Compose for Development

```yaml
# docker-compose.yml
version: '3.8'

services:
  api:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: development
      DATABASE_URL: postgresql://postgres:password@postgres:5432/casino
      REDIS_URL: redis://redis:6379
    depends_on:
      - postgres
      - redis
    volumes:
      - ./src:/app/src
      - /app/node_modules
    command: npm run dev

  postgres:
    image: postgres:15-alpine
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: casino
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init-scripts:/docker-entrypoint-initdb.d

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

  rabbitmq:
    image: rabbitmq:3-management-alpine
    ports:
      - "5672:5672"
      - "15672:15672"
    environment:
      RABBITMQ_DEFAULT_USER: admin
      RABBITMQ_DEFAULT_PASS: password
    volumes:
      - rabbitmq_data:/var/lib/rabbitmq

  kafka:
    image: bitnami/kafka:latest
    ports:
      - "9092:9092"
    environment:
      KAFKA_CFG_NODE_ID: 0
      KAFKA_CFG_PROCESS_ROLES: controller,broker
      KAFKA_CFG_LISTENERS: PLAINTEXT://:9092,CONTROLLER://:9093
      KAFKA_CFG_LISTENER_SECURITY_PROTOCOL_MAP: CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT
      KAFKA_CFG_CONTROLLER_QUORUM_VOTERS: 0@kafka:9093
      KAFKA_CFG_CONTROLLER_LISTENER_NAMES: CONTROLLER
    volumes:
      - kafka_data:/bitnami/kafka

volumes:
  postgres_data:
  redis_data:
  rabbitmq_data:
  kafka_data:
```

### Production Optimizations

```dockerfile
# Optimized production Dockerfile
FROM node:18-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:18-alpine AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nodejs

COPY --from=deps --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/package.json ./

USER nodejs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"

CMD ["node", "dist/index.js"]
```

### Docker Best Practices

```dockerfile
# 1. Use specific base image versions
FROM node:18.17.0-alpine

# 2. Minimize layers
RUN apk add --no-cache python3 make g++ && \
    npm ci && \
    apk del python3 make g++

# 3. Use .dockerignore
# .dockerignore
node_modules
dist
.git
.env
*.log
coverage

# 4. Multi-stage builds
# Build stage
FROM node:18-alpine AS build
WORKDIR /app
COPY . .
RUN npm run build

# Production stage
FROM node:18-alpine
COPY --from=build /app/dist ./dist

# 5. Security scanning
docker scan myapp:latest

# 6. Use BuildKit for faster builds
# docker buildx build --platform linux/amd64,linux/arm64 -t myapp:latest .
```

---

## CI/CD Integration

### GitHub Actions

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: password
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'pnpm'

      - name: Install pnpm
        run: npm install -g pnpm

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Lint
        run: pnpm lint

      - name: Type check
        run: pnpm type-check

      - name: Test
        run: pnpm test --coverage

      - name: Build
        run: pnpm build

      - name: Upload coverage
        uses: codecov/codecov-action@v3

  build-docker:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'

    steps:
      - uses: actions/checkout@v3

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v2

      - name: Login to DockerHub
        uses: docker/login-action@v2
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}

      - name: Build and push
        uses: docker/build-push-action@v4
        with:
          context: .
          push: true
          tags: myapp/api:latest,myapp/api:${{ github.sha }}
          cache-from: type=registry,ref=myapp/api:latest
          cache-to: type=inline
```

---

## Interview Questions

**Q: What are phantom dependencies and how does pnpm solve this?**
- Phantom dependencies are packages used in code but not declared in package.json (accessible due to npm's flat node_modules)
- pnpm uses symlinks and strict dependency resolution
- Each package only accesses its declared dependencies

**Q: When to use monorepo vs multi-repo?**
- **Monorepo**: Shared code, coordinated changes, consistent tooling, atomic commits
- **Multi-repo**: Independent deployment cycles, different tech stacks, separate teams

**Q: Explain Docker multi-stage builds.**
- Separate build and runtime environments
- Reduces final image size
- Improves security (no build tools in production)
- Example: Build with full Node.js, run with alpine + only dist files

**Q: How would you optimize Docker build times?**
- Use BuildKit
- Layer caching (copy package.json first)
- Multi-stage builds
- .dockerignore
- Use smaller base images (alpine)
- Parallelize with buildx

---

**References:**
- [NX Documentation](https://nx.dev)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)

**Next:** [APIs: REST, GraphQL, Protobuf](./13-apis.md)
