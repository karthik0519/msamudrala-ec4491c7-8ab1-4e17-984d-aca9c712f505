# Architecture Documentation

## Overview

The Secure Task Management System is built as a full-stack application using an NX monorepo structure. This document describes the architecture, design decisions, and technology choices.

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                              │
│                    (Angular Frontend)                        │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/HTTPS
                     │ JWT Token
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    NestJS Backend API                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │     Auth     │  │    Tasks     │  │    Audit     │     │
│  │   Module     │  │   Module     │  │   Module     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │    Users     │  │Organizations │  │    RBAC      │     │
│  │   Module     │  │   Module     │  │   Guards     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└────────────────────┬────────────────────────────────────────┘
                     │ TypeORM
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    SQLite Database                           │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐   │
│  │Users │ │Roles │ │Perms │ │Tasks │ │ Orgs │ │Audit │   │
│  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘ └──────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Monorepo Structure

### NX Workspace Layout

```
workspace/
├── apps/
│   ├── api/                    # Backend NestJS application
│   ├── dashboard/              # Frontend Angular application
│   └── api-e2e/               # End-to-end tests
├── libs/
│   ├── data/                  # Shared data models and DTOs
│   └── auth/                  # Shared authentication logic
├── tools/                     # Build and development tools
└── dist/                      # Build output
```

### Why NX Monorepo?

1. **Code Sharing**: Share TypeScript interfaces and DTOs between frontend and backend
2. **Consistent Tooling**: Single configuration for linting, testing, and building
3. **Dependency Management**: Unified dependency graph and caching
4. **Developer Experience**: Run multiple apps with a single command
5. **Type Safety**: End-to-end type safety from database to UI

## Backend Architecture (NestJS)

### Module Structure

```
apps/api/src/
├── main.ts                    # Application entry point
├── app/
│   ├── app.module.ts         # Root module
│   ├── app.controller.ts     # Health check endpoint
│   └── app.service.ts
├── auth/                      # Authentication module
│   ├── auth.module.ts
│   ├── auth.service.ts       # JWT generation, validation
│   ├── auth.controller.ts    # Login endpoint
│   ├── jwt.strategy.ts       # Passport JWT strategy
│   ├── jwt-auth.guard.ts     # Route protection
│   └── guards/
│       ├── roles.guard.ts    # Role-based access
│       └── permissions.guard.ts
├── users/                     # User management
│   ├── users.module.ts
│   ├── users.service.ts
│   └── users.controller.ts
├── organizations/             # Organization hierarchy
│   ├── organizations.module.ts
│   └── organizations.service.ts
├── tasks/                     # Task CRUD operations
│   ├── tasks.module.ts
│   ├── tasks.service.ts      # Business logic + RBAC
│   └── tasks.controller.ts   # REST endpoints
├── audit/                     # Audit logging
│   ├── audit.module.ts
│   ├── audit.service.ts
│   ├── audit.controller.ts
│   └── audit.interceptor.ts  # Automatic logging
├── entities/                  # TypeORM entities
│   ├── user.entity.ts
│   ├── organization.entity.ts
│   ├── role.entity.ts
│   ├── permission.entity.ts
│   ├── task.entity.ts
│   └── audit-log.entity.ts
└── database/                  # Database configuration
    ├── database.module.ts
    ├── data-source.ts
    ├── migrations/
    └── seeders/
```

### Design Patterns

#### 1. Module Pattern
Each feature is encapsulated in its own NestJS module with clear boundaries.

#### 2. Repository Pattern
TypeORM repositories abstract database operations.

#### 3. Guard Pattern
Guards handle authentication and authorization at the route level.

#### 4. Interceptor Pattern
Interceptors handle cross-cutting concerns like audit logging.

#### 5. DTO Pattern
Data Transfer Objects validate and transform request/response data.

### Request Flow

```
1. HTTP Request
   ↓
2. JwtAuthGuard (validates token)
   ↓
3. RolesGuard (checks permissions)
   ↓
4. Controller (validates DTO)
   ↓
5. Service (business logic + RBAC)
   ↓
6. Repository (database operations)
   ↓
7. AuditInterceptor (logs action)
   ↓
8. HTTP Response
```

## Frontend Architecture (Angular)

### Application Structure

```
apps/dashboard/src/
├── main.ts                    # Bootstrap application
├── app/
│   ├── app.ts                # Root component
│   ├── app.config.ts         # Application configuration
│   ├── app.routes.ts         # Route definitions
│   ├── core/                 # Core services and guards
│   │   ├── services/
│   │   │   ├── auth.service.ts
│   │   │   ├── api.service.ts
│   │   │   └── state.service.ts
│   │   ├── guards/
│   │   │   └── auth.guard.ts
│   │   └── interceptors/
│   │       └── auth.interceptor.ts
│   └── features/             # Feature modules
│       ├── auth/
│       │   └── login/
│       │       ├── login.component.ts
│       │       ├── login.component.html
│       │       └── login.component.css
│       └── tasks/
│           ├── dashboard/
│           ├── components/
│           │   ├── task-list/
│           │   ├── task-form/
│           │   └── task-card/
│           └── services/
│               ├── task.service.ts
│               └── task-state.service.ts
├── environments/
│   ├── environment.ts
│   └── environment.prod.ts
└── styles.css                # Global styles (Tailwind)
```

### Design Patterns

#### 1. Standalone Components
Modern Angular approach with no NgModules.

#### 2. Service Pattern
Services handle business logic and state management.

#### 3. Guard Pattern
Route guards protect authenticated routes.

#### 4. Interceptor Pattern
HTTP interceptor adds JWT tokens automatically.

#### 5. Observable Pattern
RxJS observables for reactive state management.

### Component Architecture

```
┌─────────────────────────────────────────┐
│         Dashboard Component              │
│  (Container - Smart Component)           │
│                                          │
│  ┌────────────────────────────────────┐ │
│  │      Task List Component           │ │
│  │  (Presentational Component)        │ │
│  │                                    │ │
│  │  ┌──────────────────────────────┐ │ │
│  │  │   Task Card Component        │ │ │
│  │  │  (Presentational Component)  │ │ │
│  │  │                              │ │ │
│  │  │  ┌────────────────────────┐ │ │ │
│  │  │  │  Task Form Component   │ │ │ │
│  │  │  │  (Presentational)      │ │ │ │
│  │  │  └────────────────────────┘ │ │ │
│  │  └──────────────────────────────┘ │ │
│  └────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

## Shared Libraries

### @workspace/data

Contains shared TypeScript interfaces and DTOs used by both frontend and backend.

```typescript
// Interfaces
export interface IUser { ... }
export interface ITask { ... }
export interface IOrganization { ... }

// DTOs
export interface CreateTaskDto { ... }
export interface UpdateTaskDto { ... }
export interface LoginDto { ... }

// Enums
export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type TaskCategory = 'Work' | 'Personal' | 'Other';
export type TaskPriority = 'low' | 'medium' | 'high';
```

### @workspace/auth

Contains shared RBAC logic and utilities.

```typescript
export class RbacUtils {
  static hasPermission(user, resource, action): boolean
  static canAccessOrganization(user, orgId, hierarchy): boolean
  static getAccessibleOrganizations(user, hierarchy): string[]
}

export const Roles = (...roles: string[]) => SetMetadata(...)
export const RequirePermission = (resource, action) => SetMetadata(...)
```

## Technology Choices

### Backend Technologies

| Technology | Purpose | Why Chosen |
|-----------|---------|------------|
| **NestJS** | Backend framework | TypeScript-first, modular architecture, excellent DI |
| **TypeORM** | ORM | Type-safe database operations, migrations support |
| **SQLite** | Database | Zero-config, perfect for development and demos |
| **JWT** | Authentication | Stateless, scalable, industry standard |
| **bcrypt** | Password hashing | Secure, configurable salt rounds |
| **class-validator** | Validation | Decorator-based, integrates with NestJS |
| **Passport** | Auth middleware | Flexible, well-maintained, NestJS integration |

### Frontend Technologies

| Technology | Purpose | Why Chosen |
|-----------|---------|------------|
| **Angular** | Frontend framework | TypeScript-first, comprehensive, enterprise-ready |
| **TailwindCSS** | Styling | Utility-first, rapid development, consistent design |
| **RxJS** | Reactive programming | Built into Angular, powerful state management |
| **Standalone Components** | Architecture | Modern Angular, simpler, better tree-shaking |

### Development Tools

| Tool | Purpose | Why Chosen |
|------|---------|------------|
| **NX** | Monorepo management | Best-in-class tooling, caching, dependency graph |
| **Jest** | Testing | Fast, comprehensive, great TypeScript support |
| **fast-check** | Property testing | Thorough testing, finds edge cases |
| **ESLint** | Linting | Industry standard, configurable |
| **Prettier** | Formatting | Consistent code style |

## Security Architecture

### Authentication Flow

```
1. User submits credentials
   ↓
2. Backend validates credentials
   ↓
3. Backend generates JWT token
   ↓
4. Frontend stores token (localStorage)
   ↓
5. Frontend includes token in all requests
   ↓
6. Backend validates token on each request
   ↓
7. Backend checks permissions
   ↓
8. Request processed or rejected
```

### Authorization Layers

1. **Route Guards**: Protect endpoints at the controller level
2. **Service Layer**: Verify permissions before operations
3. **Database Layer**: Enforce referential integrity

### RBAC Implementation

```
Role Hierarchy:
Owner > Admin > Viewer

Permissions:
- Owner: create, read, update, delete (all resources)
- Admin: create, read, update (own org + children)
- Viewer: create, read (own org only)

Organizational Scope:
- Owner: Entire hierarchy
- Admin: Own org + child orgs
- Viewer: Own org only
```

## Data Flow

### Task Creation Flow

```
Frontend:
1. User fills form
2. Form validation
3. TaskService.createTask()
   ↓
4. HTTP POST /tasks
   ↓
Backend:
5. JwtAuthGuard validates token
6. Controller validates DTO
7. TasksService.create()
8. Check permissions
9. Set owner and org
10. Save to database
11. AuditInterceptor logs action
    ↓
12. Return created task
    ↓
Frontend:
13. TaskStateService.addTask()
14. Update UI
```

### Task Retrieval Flow

```
Frontend:
1. Component loads
2. TaskService.getTasks(filters)
   ↓
Backend:
3. JwtAuthGuard validates token
4. TasksService.findAll()
5. Get user's accessible orgs
6. Query tasks with filters
7. Apply org scope filter
8. Return filtered tasks
   ↓
Frontend:
9. TaskStateService.setTasks()
10. Render task list
```

## Performance Considerations

### Backend Optimizations

1. **Database Indexes**: On frequently queried fields
2. **Query Optimization**: Use TypeORM query builder for complex queries
3. **Caching**: NX caching for builds and tests
4. **Lazy Loading**: Modules loaded on demand

### Frontend Optimizations

1. **Lazy Loading**: Routes loaded on demand
2. **OnPush Change Detection**: Reduce change detection cycles
3. **Standalone Components**: Better tree-shaking
4. **RxJS Operators**: Efficient data streams
5. **TailwindCSS Purging**: Remove unused styles in production

## Scalability Considerations

### Current Architecture

- Single server deployment
- SQLite database
- Suitable for: Development, demos, small teams

### Future Scalability

To scale for production:

1. **Database**: Migrate to PostgreSQL or MySQL
2. **Caching**: Add Redis for session/data caching
3. **Load Balancing**: Multiple API instances behind load balancer
4. **CDN**: Serve frontend assets via CDN
5. **Microservices**: Split into separate services if needed
6. **Message Queue**: Add RabbitMQ/Kafka for async operations

## Testing Strategy

### Backend Testing

- **Unit Tests**: Services, utilities, guards
- **Integration Tests**: API endpoints with Supertest
- **Property Tests**: RBAC logic with fast-check
- **E2E Tests**: Full user workflows

### Frontend Testing

- **Unit Tests**: Services, utilities
- **Component Tests**: Component logic and rendering
- **Integration Tests**: Component interactions
- **E2E Tests**: User workflows with Playwright

## Deployment Architecture

### Development

```
Developer Machine
├── Backend: localhost:3000
├── Frontend: localhost:4200
└── Database: data/taskdb.sqlite
```

### Production (Recommended)

```
┌─────────────────────────────────────────┐
│              Load Balancer               │
└────────────┬────────────────────────────┘
             │
    ┌────────┴────────┐
    │                 │
┌───▼────┐      ┌────▼───┐
│ API #1 │      │ API #2 │
└───┬────┘      └────┬───┘
    │                │
    └────────┬───────┘
             │
    ┌────────▼────────┐
    │   PostgreSQL    │
    └─────────────────┘

┌─────────────────────────────────────────┐
│              CDN                         │
│         (Frontend Assets)                │
└─────────────────────────────────────────┘
```

## Conclusion

This architecture provides:

- **Modularity**: Clear separation of concerns
- **Scalability**: Can grow from development to production
- **Maintainability**: Well-organized, documented code
- **Security**: Multiple layers of protection
- **Type Safety**: End-to-end TypeScript
- **Testability**: Comprehensive test coverage
- **Developer Experience**: Modern tooling and practices
