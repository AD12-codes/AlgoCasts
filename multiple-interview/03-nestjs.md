# NestJS Framework

## Overview

NestJS is a progressive Node.js framework for building efficient, reliable, and scalable server-side applications. It uses TypeScript by default and combines elements of OOP, FP, and FRP. Built on top of Express (or optionally Fastify), NestJS is ideal for enterprise applications like financial transaction systems.

---

## Core Concepts

### 1. Architecture & Building Blocks

```typescript
// main.ts - Application Bootstrap
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip properties that don't have decorators
      forbidNonWhitelisted: true, // Throw error if non-whitelisted properties exist
      transform: true, // Automatically transform payloads to DTO instances
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  
  // CORS
  app.enableCors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
    credentials: true,
  });
  
  // Global prefix
  app.setGlobalPrefix('api/v1');
  
  await app.listen(3000);
  console.log(`Application is running on: ${await app.getUrl()}`);
}

bootstrap();
```

### 2. Module System

```typescript
// app.module.ts - Root Module
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionModule } from './transaction/transaction.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env.${process.env.NODE_ENV || 'development'}`,
    }),
    
    // Database
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '5432'),
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      autoLoadEntities: true,
      synchronize: process.env.NODE_ENV === 'development',
    }),
    
    // Feature modules
    TransactionModule,
    UserModule,
    AuthModule,
  ],
})
export class AppModule {}

// transaction.module.ts - Feature Module
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionController } from './transaction.controller';
import { TransactionService } from './transaction.service';
import { Transaction } from './entities/transaction.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction])],
  controllers: [TransactionController],
  providers: [TransactionService],
  exports: [TransactionService], // Export for use in other modules
})
export class TransactionModule {}
```

### 3. Controllers & Routing

```typescript
// transaction.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
  UseInterceptors,
  ParseUUIDPipe,
} from '@nestjs/common';
import { TransactionService } from './transaction.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { TransactionQueryDto } from './dto/transaction-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { LoggingInterceptor } from '../common/interceptors/logging.interceptor';
import { User } from '../user/entities/user.entity';

@Controller('transactions')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(LoggingInterceptor)
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles('user', 'admin')
  async create(
    @Body() createTransactionDto: CreateTransactionDto,
    @CurrentUser() user: User,
  ) {
    return this.transactionService.create(createTransactionDto, user.id);
  }

  @Get()
  @Roles('user', 'admin')
  async findAll(
    @Query() query: TransactionQueryDto,
    @CurrentUser() user: User,
  ) {
    return this.transactionService.findAll(query, user.id);
  }

  @Get(':id')
  @Roles('user', 'admin')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    return this.transactionService.findOne(id, user.id);
  }
}
```

### 4. Services & Dependency Injection

```typescript
// transaction.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction, TransactionType, TransactionStatus } from './entities/transaction.entity';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { TransactionQueryDto } from './dto/transaction-query.dto';

@Injectable()
export class TransactionService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
  ) {}

  async create(dto: CreateTransactionDto, userId: string): Promise<Transaction> {
    // Validate business rules
    if (dto.type === TransactionType.WITHDRAWAL) {
      await this.validateWithdrawal(userId, dto.amount);
    }

    const transaction = this.transactionRepository.create({
      ...dto,
      userId,
      status: TransactionStatus.PENDING,
    });

    return this.transactionRepository.save(transaction);
  }

  async findAll(query: TransactionQueryDto, userId: string): Promise<Transaction[]> {
    const { type, status, startDate, endDate, limit = 50, offset = 0 } = query;

    const queryBuilder = this.transactionRepository
      .createQueryBuilder('transaction')
      .where('transaction.userId = :userId', { userId })
      .orderBy('transaction.createdAt', 'DESC')
      .take(limit)
      .skip(offset);

    if (type) {
      queryBuilder.andWhere('transaction.type = :type', { type });
    }

    if (status) {
      queryBuilder.andWhere('transaction.status = :status', { status });
    }

    if (startDate) {
      queryBuilder.andWhere('transaction.createdAt >= :startDate', { startDate });
    }

    if (endDate) {
      queryBuilder.andWhere('transaction.createdAt <= :endDate', { endDate });
    }

    return queryBuilder.getMany();
  }

  async findOne(id: string, userId: string): Promise<Transaction> {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId },
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }

    return transaction;
  }

  private async validateWithdrawal(userId: string, amount: number): Promise<void> {
    const balance = await this.getBalance(userId);
    
    if (balance < amount) {
      throw new BadRequestException(
        `Insufficient balance. Required: ${amount}, Available: ${balance}`,
      );
    }
  }

  private async getBalance(userId: string): Promise<number> {
    const result = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select('SUM(CASE WHEN type IN (:...creditTypes) THEN amount ELSE -amount END)', 'balance')
      .where('transaction.userId = :userId', { userId })
      .andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED })
      .setParameters({
        creditTypes: [TransactionType.DEPOSIT, TransactionType.WIN],
      })
      .getRawOne();

    return parseFloat(result.balance || '0');
  }
}
```

### 5. DTOs & Validation

```typescript
// dto/create-transaction.dto.ts
import { IsEnum, IsNumber, IsPositive, IsOptional, IsObject, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { TransactionType } from '../entities/transaction.entity';

export class CreateTransactionDto {
  @IsEnum(TransactionType)
  type: TransactionType;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(0.01)
  @Max(1000000)
  @Type(() => Number)
  amount: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

// dto/transaction-query.dto.ts
import { IsOptional, IsEnum, IsDateString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { TransactionType, TransactionStatus } from '../entities/transaction.entity';

export class TransactionQueryDto {
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number = 50;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  offset?: number = 0;
}
```

---

## Advanced Features

### 1. Guards (Authentication & Authorization)

```typescript
// guards/jwt-auth.guard.ts
import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      throw err || new UnauthorizedException('Invalid token');
    }
    return user;
  }
}

// guards/roles.guard.ts
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    
    const hasRole = requiredRoles.some((role) => user.roles?.includes(role));
    
    if (!hasRole) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}

// guards/throttle.guard.ts - Rate limiting
import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    // Use user ID if authenticated, otherwise IP
    return req.user?.id || req.ip;
  }

  protected errorMessage = 'Too many requests. Please try again later.';
}
```

### 2. Interceptors

```typescript
// interceptors/logging.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body } = request;
    const userAgent = request.get('user-agent') || '';
    const ip = request.ip;

    this.logger.log(`Incoming Request: ${method} ${url} - ${userAgent} ${ip}`);

    const now = Date.now();
    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse();
          const { statusCode } = response;
          const contentLength = response.get('content-length');

          this.logger.log(
            `Outgoing Response: ${method} ${url} ${statusCode} ${contentLength} - ${Date.now() - now}ms`,
          );
        },
        error: (error) => {
          this.logger.error(
            `Request Failed: ${method} ${url} - ${error.message}`,
            error.stack,
          );
        },
      }),
    );
  }
}

// interceptors/transform.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    return next.handle().pipe(
      map((data) => ({
        success: true,
        data,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}

// interceptors/cache.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  private cache = new Map<string, any>();

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const key = `${request.method}:${request.url}`;

    const cachedResponse = this.cache.get(key);
    if (cachedResponse) {
      return of(cachedResponse);
    }

    return next.handle().pipe(
      tap((response) => {
        this.cache.set(key, response);
        // Clear cache after 60 seconds
        setTimeout(() => this.cache.delete(key), 60000);
      }),
    );
  }
}
```

### 3. Pipes

```typescript
// pipes/parse-transaction-type.pipe.ts
import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { TransactionType } from '../entities/transaction.entity';

@Injectable()
export class ParseTransactionTypePipe implements PipeTransform<string, TransactionType> {
  transform(value: string): TransactionType {
    const upperValue = value.toUpperCase();
    
    if (!Object.values(TransactionType).includes(upperValue as TransactionType)) {
      throw new BadRequestException(`Invalid transaction type: ${value}`);
    }
    
    return upperValue as TransactionType;
  }
}

// Usage in controller
@Get('by-type/:type')
async findByType(
  @Param('type', ParseTransactionTypePipe) type: TransactionType,
) {
  return this.transactionService.findByType(type);
}
```

### 4. Exception Filters

```typescript
// filters/http-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    const error =
      typeof exceptionResponse === 'string'
        ? { message: exceptionResponse }
        : (exceptionResponse as object);

    this.logger.error(
      `HTTP ${status} Error: ${request.method} ${request.url}`,
      JSON.stringify(error),
    );

    response.status(status).json({
      success: false,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      ...error,
    });
  }
}

// filters/all-exceptions.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.message
        : 'Internal server error';

    this.logger.error(
      `Unhandled Exception: ${message}`,
      exception instanceof Error ? exception.stack : '',
    );

    response.status(status).json({
      success: false,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
    });
  }
}

// Apply globally in main.ts
app.useGlobalFilters(new AllExceptionsFilter());
```

### 5. Custom Decorators

```typescript
// decorators/roles.decorator.ts
import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

// decorators/current-user.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (data: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    return data ? user?.[data] : user;
  },
);

// Usage
@Get('profile')
getProfile(@CurrentUser() user: User) {
  return user;
}

@Get('balance')
getBalance(@CurrentUser('id') userId: string) {
  return this.userService.getBalance(userId);
}

// decorators/api-pagination.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

export const Pagination = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): PaginationParams => {
    const request = ctx.switchToHttp().getRequest();
    const page = parseInt(request.query.page) || 1;
    const limit = parseInt(request.query.limit) || 50;
    const offset = (page - 1) * limit;

    return { page, limit, offset };
  },
);

// Usage
@Get()
findAll(@Pagination() pagination: PaginationParams) {
  return this.transactionService.findAll(pagination);
}
```

---

## Testing

### 1. Unit Testing

```typescript
// transaction.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionService } from './transaction.service';
import { Transaction, TransactionType, TransactionStatus } from './entities/transaction.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('TransactionService', () => {
  let service: TransactionService;
  let repository: Repository<Transaction>;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionService,
        {
          provide: getRepositoryToken(Transaction),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<TransactionService>(TransactionService);
    repository = module.get<Repository<Transaction>>(getRepositoryToken(Transaction));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a transaction successfully', async () => {
      const dto = {
        type: TransactionType.DEPOSIT,
        amount: 100,
      };
      const userId = 'user-123';
      const createdTransaction = { id: 'tx-1', ...dto, userId, status: TransactionStatus.PENDING };

      mockRepository.create.mockReturnValue(createdTransaction);
      mockRepository.save.mockResolvedValue(createdTransaction);

      const result = await service.create(dto, userId);

      expect(mockRepository.create).toHaveBeenCalledWith({
        ...dto,
        userId,
        status: TransactionStatus.PENDING,
      });
      expect(mockRepository.save).toHaveBeenCalledWith(createdTransaction);
      expect(result).toEqual(createdTransaction);
    });

    it('should throw BadRequestException for withdrawal with insufficient balance', async () => {
      const dto = {
        type: TransactionType.WITHDRAWAL,
        amount: 1000,
      };
      const userId = 'user-123';

      // Mock balance check to return low balance
      jest.spyOn(service as any, 'getBalance').mockResolvedValue(500);

      await expect(service.create(dto, userId)).rejects.toThrow(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('should return a transaction if found', async () => {
      const transaction = {
        id: 'tx-1',
        userId: 'user-123',
        amount: 100,
        type: TransactionType.DEPOSIT,
      };

      mockRepository.findOne.mockResolvedValue(transaction);

      const result = await service.findOne('tx-1', 'user-123');

      expect(result).toEqual(transaction);
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'tx-1', userId: 'user-123' },
      });
    });

    it('should throw NotFoundException if transaction not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('tx-1', 'user-123')).rejects.toThrow(NotFoundException);
    });
  });
});
```

### 2. E2E Testing

```typescript
// transaction.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { TransactionType } from '../src/transaction/entities/transaction.entity';

describe('TransactionController (e2e)', () => {
  let app: INestApplication;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    // Login to get auth token
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'test@test.com', password: 'password123' })
      .expect(200);

    authToken = loginResponse.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/transactions (POST)', () => {
    it('should create a deposit transaction', () => {
      return request(app.getHttpServer())
        .post('/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          type: TransactionType.DEPOSIT,
          amount: 100.50,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.type).toBe(TransactionType.DEPOSIT);
          expect(res.body.amount).toBe(100.50);
        });
    });

    it('should reject invalid transaction type', () => {
      return request(app.getHttpServer())
        .post('/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          type: 'INVALID_TYPE',
          amount: 100,
        })
        .expect(400);
    });

    it('should reject negative amount', () => {
      return request(app.getHttpServer())
        .post('/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          type: TransactionType.DEPOSIT,
          amount: -100,
        })
        .expect(400);
    });
  });

  describe('/transactions (GET)', () => {
    it('should return user transactions', () => {
      return request(app.getHttpServer())
        .get('/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('should filter transactions by type', () => {
      return request(app.getHttpServer())
        .get('/transactions')
        .query({ type: TransactionType.DEPOSIT })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          res.body.forEach((tx) => {
            expect(tx.type).toBe(TransactionType.DEPOSIT);
          });
        });
    });

    it('should reject unauthorized requests', () => {
      return request(app.getHttpServer())
        .get('/transactions')
        .expect(401);
    });
  });
});
```

---

## Interview Questions

### Conceptual

1. **Q: Explain NestJS's dependency injection system.**
   - A: NestJS uses IoC container with @Injectable() decorators. Providers are registered in module metadata and injected via constructor. Supports various scopes (singleton, request, transient) and custom providers.

2. **Q: What's the difference between Guards, Interceptors, and Middleware?**
   - A: **Middleware** runs before route handler, no access to execution context. **Guards** determine if request proceeds (auth/authz), run after middleware. **Interceptors** wrap request/response, can transform data, run before and after handler.

3. **Q: How would you implement rate limiting in NestJS?**
   - A: Use @nestjs/throttler package with ThrottlerModule, configure TTL and limit. Can create custom guards for per-user rate limiting using Redis for distributed systems.

### Practical

4. **Q: Design a transaction processing system with NestJS.**
   - Implement idempotency using unique transaction IDs
   - Use database transactions for consistency
   - Implement event-driven architecture for async processing
   - Add circuit breakers for external services
   - Use Bull queue for background processing

5. **Q: How do you handle database transactions in NestJS?**
   ```typescript
   async transfer(from: string, to: string, amount: number) {
     return this.dataSource.transaction(async (manager) => {
       await manager.decrement(Account, { id: from }, 'balance', amount);
       await manager.increment(Account, { id: to }, 'balance', amount);
     });
   }
   ```

---

## Best Practices

1. ✅ **Use dependency injection** for loose coupling
2. ✅ **Implement proper error handling** with exception filters
3. ✅ **Validate all inputs** with DTOs and class-validator
4. ✅ **Use guards** for authentication and authorization
5. ✅ **Implement logging** with interceptors
6. ✅ **Write tests** for services and controllers
7. ✅ **Use configuration module** for environment variables
8. ✅ **Implement rate limiting** to prevent abuse
9. ✅ **Use TypeORM transactions** for data consistency
10. ✅ **Follow module structure** for scalability

---

**Next:** [PostgreSQL Deep Dive](./04-postgresql.md)
