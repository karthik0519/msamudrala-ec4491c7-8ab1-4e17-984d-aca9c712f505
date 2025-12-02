# Data Model Documentation

## Overview

This document describes the data model for the Secure Task Management System, including all entities, their relationships, and the organizational hierarchy structure.

## Entity Relationship Diagram

```
┌─────────────────────┐
│   Organization      │
│─────────────────────│
│ id: UUID (PK)       │
│ name: string        │
│ parentId: UUID (FK) │◄──┐ Self-reference
│ createdAt: datetime │   │ (2-level hierarchy)
│ updatedAt: datetime │   │
└──────────┬──────────┘   │
           │              │
           │ belongs to   │
           │              │
┌──────────▼──────────┐   │
│       User          │   │
│─────────────────────│   │
│ id: UUID (PK)       │   │
│ email: string       │   │
│ password: string    │   │ (bcrypt hash)
│ name: string        │   │
│ roleId: UUID (FK)   │───┼──┐
│ organizationId: FK  │───┘  │
│ createdAt: datetime │      │
│ updatedAt: datetime │      │
└──────────┬──────────┘      │
           │                 │
           │ owns            │
           │                 │
┌──────────▼──────────┐      │
│       Task          │      │
│─────────────────────│      │
│ id: UUID (PK)       │      │
│ title: string       │      │
│ description: text   │      │
│ status: enum        │      │
│ category: enum      │      │
│ priority: enum      │      │
│ ownerId: UUID (FK)  │──────┘
│ organizationId: FK  │
│ createdAt: datetime │
│ updatedAt: datetime │
└─────────────────────┘

┌─────────────────────┐       ┌─────────────────────┐
│       Role          │       │    Permission       │
│─────────────────────│       │─────────────────────│
│ id: UUID (PK)       │◄──────│ id: UUID (PK)       │
│ name: enum          │       │ resource: string    │
│ createdAt: datetime │       │ action: enum        │
│ updatedAt: datetime │       │ roleId: UUID (FK)   │
└─────────────────────┘       │ createdAt: datetime │
                              │ updatedAt: datetime │
                              └─────────────────────┘

┌─────────────────────┐
│     AuditLog        │
│─────────────────────│
│ id: UUID (PK)       │
│ userId: UUID (FK)   │
│ action: string      │
│ resource: string    │
│ resourceId: UUID    │
│ timestamp: datetime │
│ details: JSON       │
└─────────────────────┘
```

## Entities

### User

Represents a user in the system with authentication credentials and role assignment.

**Table:** `users`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique identifier |
| email | VARCHAR(255) | UNIQUE, NOT NULL | User's email address (login) |
| password | VARCHAR(255) | NOT NULL | Bcrypt hashed password |
| name | VARCHAR(255) | NOT NULL | User's display name |
| roleId | UUID | FOREIGN KEY → roles(id) | User's role |
| organizationId | UUID | FOREIGN KEY → organizations(id) | User's organization |
| createdAt | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updatedAt | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Indexes:**
- `idx_users_email` on `email` (for login lookups)
- `idx_users_organization` on `organizationId` (for org queries)
- `idx_users_role` on `roleId` (for role queries)

**Relationships:**
- Belongs to one `Role`
- Belongs to one `Organization`
- Has many `Tasks` (as owner)
- Has many `AuditLogs`

**Example:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "owner@acme.com",
  "password": "$2b$10$...",
  "name": "John Owner",
  "roleId": "660e8400-e29b-41d4-a716-446655440000",
  "organizationId": "770e8400-e29b-41d4-a716-446655440000",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### Organization

Represents an organizational unit in a 2-level hierarchy.

**Table:** `organizations`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique identifier |
| name | VARCHAR(255) | NOT NULL | Organization name |
| parentId | UUID | FOREIGN KEY → organizations(id), NULLABLE | Parent organization (null for root) |
| createdAt | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updatedAt | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Indexes:**
- `idx_organizations_parent` on `parentId` (for hierarchy queries)

**Relationships:**
- Has one parent `Organization` (nullable)
- Has many child `Organizations`
- Has many `Users`
- Has many `Tasks`

**Hierarchy Rules:**
- Maximum 2 levels deep
- Root organizations have `parentId = null`
- Child organizations reference their parent

**Example:**
```json
{
  "id": "770e8400-e29b-41d4-a716-446655440000",
  "name": "Acme Corporation",
  "parentId": null,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### Role

Represents a user role with associated permissions.

**Table:** `roles`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique identifier |
| name | ENUM | UNIQUE, NOT NULL | Role name: 'Owner', 'Admin', 'Viewer' |
| createdAt | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updatedAt | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Valid Role Names:**
- `Owner`: Full system access
- `Admin`: Organization and child access
- `Viewer`: Own organization access only

**Relationships:**
- Has many `Permissions`
- Has many `Users`

**Role Hierarchy:**
```
Owner (highest)
  ↓ inherits all permissions from
Admin
  ↓ inherits all permissions from
Viewer (lowest)
```

**Example:**
```json
{
  "id": "660e8400-e29b-41d4-a716-446655440000",
  "name": "Owner",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### Permission

Represents an action that a role can perform on a resource.

**Table:** `permissions`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique identifier |
| resource | VARCHAR(100) | NOT NULL | Resource name (e.g., 'tasks') |
| action | ENUM | NOT NULL | Action: 'create', 'read', 'update', 'delete' |
| roleId | UUID | FOREIGN KEY → roles(id) | Associated role |
| createdAt | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updatedAt | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Unique Constraint:** `(resource, action, roleId)`

**Valid Actions:**
- `create`: Create new resources
- `read`: View resources
- `update`: Modify existing resources
- `delete`: Remove resources

**Relationships:**
- Belongs to one `Role`

**Permission Matrix:**

| Role | Resource | Actions |
|------|----------|---------|
| Owner | tasks | create, read, update, delete |
| Owner | audit-logs | read |
| Admin | tasks | create, read, update |
| Admin | audit-logs | read |
| Viewer | tasks | create, read |

**Example:**
```json
{
  "id": "880e8400-e29b-41d4-a716-446655440000",
  "resource": "tasks",
  "action": "create",
  "roleId": "660e8400-e29b-41d4-a716-446655440000",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### Task

Represents a task that users can create and manage.

**Table:** `tasks`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique identifier |
| title | VARCHAR(255) | NOT NULL | Task title |
| description | TEXT | NOT NULL | Task description |
| status | ENUM | DEFAULT 'todo' | Task status |
| category | ENUM | DEFAULT 'Other' | Task category |
| priority | ENUM | DEFAULT 'medium' | Task priority |
| ownerId | UUID | FOREIGN KEY → users(id) | Task owner |
| organizationId | UUID | FOREIGN KEY → organizations(id) | Task's organization |
| createdAt | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updatedAt | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Indexes:**
- `idx_tasks_owner` on `ownerId` (for user's tasks)
- `idx_tasks_organization` on `organizationId` (for org queries)
- `idx_tasks_status` on `status` (for filtering)
- `idx_tasks_created` on `createdAt` (for sorting)

**Enums:**

**Status:**
- `todo`: Not started
- `in-progress`: Currently being worked on
- `done`: Completed

**Category:**
- `Work`: Work-related tasks
- `Personal`: Personal tasks
- `Other`: Other tasks

**Priority:**
- `low`: Low priority
- `medium`: Medium priority
- `high`: High priority

**Relationships:**
- Belongs to one `User` (owner)
- Belongs to one `Organization`

**Example:**
```json
{
  "id": "990e8400-e29b-41d4-a716-446655440000",
  "title": "Implement authentication",
  "description": "Add JWT authentication to the API",
  "status": "in-progress",
  "category": "Work",
  "priority": "high",
  "ownerId": "550e8400-e29b-41d4-a716-446655440000",
  "organizationId": "770e8400-e29b-41d4-a716-446655440000",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-02T10:30:00.000Z"
}
```

### AuditLog

Represents a log entry for auditing user actions.

**Table:** `audit_logs`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique identifier |
| userId | UUID | FOREIGN KEY → users(id) | User who performed action |
| action | VARCHAR(100) | NOT NULL | Action performed |
| resource | VARCHAR(100) | NOT NULL | Resource type |
| resourceId | UUID | NULLABLE | Specific resource ID |
| timestamp | TIMESTAMP | DEFAULT NOW() | When action occurred |
| details | JSON | NULLABLE | Additional details |

**Indexes:**
- `idx_audit_user` on `userId` (for user activity)
- `idx_audit_resource` on `resource` (for resource audits)
- `idx_audit_timestamp` on `timestamp` (for time-based queries)

**Common Actions:**
- `create`: Resource created
- `read`: Resource accessed
- `update`: Resource modified
- `delete`: Resource deleted
- `login`: User logged in

**Relationships:**
- Belongs to one `User`

**Example:**
```json
{
  "id": "aa0e8400-e29b-41d4-a716-446655440000",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "action": "create",
  "resource": "tasks",
  "resourceId": "990e8400-e29b-41d4-a716-446655440000",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "details": {
    "title": "Implement authentication",
    "ip": "192.168.1.1"
  }
}
```

## Organizational Hierarchy

### Structure

The system supports a 2-level organizational hierarchy:

```
Root Organization (Level 0)
├── Child Organization A (Level 1)
├── Child Organization B (Level 1)
└── Child Organization C (Level 1)
```

### Example Hierarchy

```
Acme Corporation (Root)
├── Engineering Department
├── Sales Department
└── Marketing Department
```

### Access Rules by Role

**Owner (in Root Organization):**
- Can access ALL organizations
- Can see tasks from: Root, Engineering, Sales, Marketing

**Admin (in Engineering Department):**
- Can access own organization and children
- Can see tasks from: Engineering only (no children in this example)
- Cannot see: Root, Sales, Marketing

**Viewer (in Sales Department):**
- Can access own organization only
- Can see tasks from: Sales only
- Cannot see: Root, Engineering, Marketing

### Hierarchy Validation

1. **Maximum Depth**: 2 levels (root + 1 child level)
2. **No Circular References**: Organizations cannot be their own parent
3. **Valid Parent**: Parent must exist and be at level 0
4. **Referential Integrity**: Cannot delete organization with children

## Data Integrity Rules

### Foreign Key Constraints

1. **User → Role**: User must have a valid role
2. **User → Organization**: User must belong to an organization
3. **Task → User**: Task must have a valid owner
4. **Task → Organization**: Task must belong to an organization
5. **Permission → Role**: Permission must be associated with a role
6. **Organization → Organization**: Parent must be a valid organization
7. **AuditLog → User**: Audit log must reference a valid user

### Cascade Rules

1. **Delete User**: 
   - Tasks remain (orphaned) or reassigned
   - Audit logs remain for historical record

2. **Delete Organization**:
   - Prevented if has users or tasks
   - Must be empty to delete

3. **Delete Role**:
   - Prevented if has users
   - Must reassign users first

4. **Delete Task**:
   - Audit log entry created
   - No cascading deletes

### Unique Constraints

1. **User.email**: Must be unique across all users
2. **Role.name**: Must be unique (Owner, Admin, Viewer)
3. **(Permission.resource, Permission.action, Permission.roleId)**: Unique combination

## Seed Data

### Default Roles

```sql
INSERT INTO roles (name) VALUES
  ('Owner'),
  ('Admin'),
  ('Viewer');
```

### Default Permissions

```sql
-- Viewer permissions
INSERT INTO permissions (resource, action, roleId) VALUES
  ('tasks', 'create', viewer_role_id),
  ('tasks', 'read', viewer_role_id);

-- Admin permissions (includes Viewer permissions)
INSERT INTO permissions (resource, action, roleId) VALUES
  ('tasks', 'create', admin_role_id),
  ('tasks', 'read', admin_role_id),
  ('tasks', 'update', admin_role_id),
  ('audit-logs', 'read', admin_role_id);

-- Owner permissions (includes Admin permissions)
INSERT INTO permissions (resource, action, roleId) VALUES
  ('tasks', 'create', owner_role_id),
  ('tasks', 'read', owner_role_id),
  ('tasks', 'update', owner_role_id),
  ('tasks', 'delete', owner_role_id),
  ('audit-logs', 'read', owner_role_id);
```

### Sample Organizations

```sql
-- Root organization
INSERT INTO organizations (name, parentId) VALUES
  ('Acme Corporation', NULL);

-- Child organizations
INSERT INTO organizations (name, parentId) VALUES
  ('Engineering Department', acme_id),
  ('Sales Department', acme_id);
```

### Sample Users

```sql
INSERT INTO users (email, password, name, roleId, organizationId) VALUES
  ('owner@acme.com', '$2b$10$...', 'John Owner', owner_role_id, acme_id),
  ('admin@acme.com', '$2b$10$...', 'Jane Admin', admin_role_id, engineering_id),
  ('viewer@acme.com', '$2b$10$...', 'Bob Viewer', viewer_role_id, sales_id);
```

## Query Examples

### Get User with Role and Organization

```sql
SELECT u.*, r.name as role_name, o.name as org_name
FROM users u
JOIN roles r ON u.roleId = r.id
JOIN organizations o ON u.organizationId = o.id
WHERE u.email = 'owner@acme.com';
```

### Get Tasks Accessible to Admin

```sql
SELECT t.*
FROM tasks t
WHERE t.organizationId IN (
  -- User's org and all child orgs
  SELECT id FROM organizations
  WHERE id = user_org_id
  OR parentId = user_org_id
);
```

### Get Permissions for Role

```sql
SELECT p.resource, p.action
FROM permissions p
WHERE p.roleId = role_id;
```

### Get Audit Logs for User

```sql
SELECT al.*
FROM audit_logs al
WHERE al.userId = user_id
ORDER BY al.timestamp DESC
LIMIT 50;
```

## Migration Strategy

### Initial Migration

Creates all tables with proper indexes and foreign keys.

```typescript
// 1701000000000-InitialSchema.ts
export class InitialSchema implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create tables
    // Add indexes
    // Add foreign keys
  }
}
```

### Future Migrations

For schema changes:

```bash
# Generate migration
npx typeorm migration:generate -n AddColumnToTask

# Run migrations
npx typeorm migration:run

# Revert migration
npx typeorm migration:revert
```

## Best Practices

1. **Always use UUIDs** for primary keys (better for distributed systems)
2. **Index foreign keys** for better join performance
3. **Use enums** for fixed value sets (status, priority, etc.)
4. **Timestamp everything** (createdAt, updatedAt)
5. **Soft deletes** for important data (add deletedAt column)
6. **Audit everything** (use audit logs for compliance)
7. **Validate at multiple layers** (database, ORM, DTO, frontend)

## Conclusion

This data model provides:

- **Clear relationships** between entities
- **Referential integrity** through foreign keys
- **Flexible hierarchy** with 2-level organizations
- **Comprehensive auditing** for compliance
- **Role-based permissions** for security
- **Scalable design** for future growth