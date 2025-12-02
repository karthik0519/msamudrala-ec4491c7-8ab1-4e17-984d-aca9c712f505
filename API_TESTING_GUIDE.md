# API Testing Guide

## Quick Start

### 1. Setup and Seed Database
```bash
npm install
npm run seed
```

### 2. Start API Server
```bash
npx nx serve api
```

Server will start at: `http://localhost:3000`

---

## Test Users

```
Owner:  owner@acme.com  / password123
Admin:  admin@acme.com  / password123
Viewer: viewer@acme.com / password123
```

---

## API Endpoints

### 1. Authentication

#### Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "owner@acme.com",
    "password": "password123"
  }'
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "owner@acme.com",
    "name": "John Owner",
    "roleId": "uuid",
    "organizationId": "uuid"
  }
}
```

**Save the `access_token` for subsequent requests!**

---

### 2. Tasks

#### Create Task
```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "title": "Implement authentication",
    "description": "Add JWT authentication to the API",
    "category": "Work",
    "priority": "high"
  }'
```

#### List Tasks
```bash
# Get all accessible tasks
curl -X GET http://localhost:3000/tasks \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# With filters
curl -X GET "http://localhost:3000/tasks?status=todo&category=Work&sortBy=priority&sortOrder=desc" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### Get Task by ID
```bash
curl -X GET http://localhost:3000/tasks/TASK_ID \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### Update Task
```bash
curl -X PUT http://localhost:3000/tasks/TASK_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "status": "in-progress",
    "priority": "medium"
  }'
```

#### Delete Task
```bash
curl -X DELETE http://localhost:3000/tasks/TASK_ID \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

### 3. Audit Logs (Owner/Admin Only)

```bash
curl -X GET http://localhost:3000/audit-log \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# With filters
curl -X GET "http://localhost:3000/audit-log?action=create&resource=tasks&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

### 4. Users (Owner/Admin Only)

#### Create User
```bash
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "email": "newuser@acme.com",
    "password": "password123",
    "name": "New User",
    "roleId": "ROLE_ID",
    "organizationId": "ORG_ID"
  }'
```

#### List Users
```bash
curl -X GET http://localhost:3000/users \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## Testing RBAC

### Test as Owner (Full Access)
```bash
# 1. Login as Owner
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"owner@acme.com","password":"password123"}' \
  | jq -r '.access_token')

# 2. Create task
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Owner Task","description":"Test","category":"Work","priority":"high"}'

# 3. View all tasks (should see all tasks in hierarchy)
curl -X GET http://localhost:3000/tasks \
  -H "Authorization: Bearer $TOKEN"

# 4. View audit logs (should work)
curl -X GET http://localhost:3000/audit-log \
  -H "Authorization: Bearer $TOKEN"
```

### Test as Admin (Org + Children Access)
```bash
# 1. Login as Admin
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@acme.com","password":"password123"}' \
  | jq -r '.access_token')

# 2. Create task
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Admin Task","description":"Test","category":"Work","priority":"medium"}'

# 3. View tasks (should see own org + children)
curl -X GET http://localhost:3000/tasks \
  -H "Authorization: Bearer $TOKEN"

# 4. View audit logs (should work)
curl -X GET http://localhost:3000/audit-log \
  -H "Authorization: Bearer $TOKEN"
```

### Test as Viewer (Own Org Only)
```bash
# 1. Login as Viewer
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"viewer@acme.com","password":"password123"}' \
  | jq -r '.access_token')

# 2. Create task
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Viewer Task","description":"Test","category":"Personal","priority":"low"}'

# 3. View tasks (should see only own org)
curl -X GET http://localhost:3000/tasks \
  -H "Authorization: Bearer $TOKEN"

# 4. Try to view audit logs (should fail - 403 Forbidden)
curl -X GET http://localhost:3000/audit-log \
  -H "Authorization: Bearer $TOKEN"
```

---

## Expected Behaviors

### Task Visibility by Role

**Owner (Acme Corporation - Root Org)**
- ✅ Can see ALL tasks in the hierarchy
- ✅ Can see tasks from Engineering Department
- ✅ Can see tasks from Sales Department
- ✅ Can create, update, delete any task

**Admin (Engineering Department - Child Org)**
- ✅ Can see tasks in Engineering Department
- ❌ Cannot see tasks in Sales Department
- ❌ Cannot see tasks in Acme Corporation (parent)
- ✅ Can create, update tasks in their org
- ❌ Cannot delete tasks

**Viewer (Sales Department - Child Org)**
- ✅ Can see tasks in Sales Department only
- ❌ Cannot see tasks in other departments
- ❌ Cannot see tasks in parent org
- ✅ Can create tasks
- ❌ Cannot update or delete tasks

### Audit Log Access
- ✅ Owner: Full access
- ✅ Admin: Full access
- ❌ Viewer: Access denied (403)

---

## Error Responses

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

### 403 Forbidden
```json
{
  "statusCode": 403,
  "message": "Insufficient permissions. Required roles: Owner, Admin"
}
```

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Task with ID xxx not found"
}
```

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": ["title should not be empty"],
  "error": "Bad Request"
}
```

---

## Postman Collection

You can import these endpoints into Postman:

1. Create a new collection
2. Add environment variables:
   - `baseUrl`: `http://localhost:3000`
   - `token`: (will be set after login)
3. Add requests as shown above
4. Use `{{baseUrl}}` and `{{token}}` in requests

---

## Testing Checklist

### Authentication
- [ ] Login with valid credentials
- [ ] Login with invalid credentials (should fail)
- [ ] Access protected endpoint without token (should fail)
- [ ] Access protected endpoint with expired token (should fail)

### Tasks - Owner
- [ ] Create task
- [ ] View all tasks (should see all orgs)
- [ ] Update any task
- [ ] Delete any task

### Tasks - Admin
- [ ] Create task
- [ ] View tasks (should see own org + children)
- [ ] Update task in own org
- [ ] Try to delete task (should fail)

### Tasks - Viewer
- [ ] Create task
- [ ] View tasks (should see own org only)
- [ ] Try to update task (should fail)
- [ ] Try to delete task (should fail)

### Audit Logs
- [ ] Owner can view audit logs
- [ ] Admin can view audit logs
- [ ] Viewer cannot view audit logs (403)
- [ ] Audit logs show all CRUD operations

### Filtering & Sorting
- [ ] Filter tasks by status
- [ ] Filter tasks by category
- [ ] Filter tasks by priority
- [ ] Sort tasks by createdAt
- [ ] Sort tasks by priority
- [ ] Combine filters and sorting

---

## Troubleshooting

### "Cannot connect to server"
- Ensure API is running: `npx nx serve api`
- Check port 3000 is not in use

### "401 Unauthorized"
- Check token is included in Authorization header
- Token format: `Bearer YOUR_TOKEN_HERE`
- Token may have expired, login again

### "403 Forbidden"
- User doesn't have required role
- Check you're logged in as correct user

### "Database not seeded"
- Run: `npm run seed`
- Check console output for success message

---

## Next Steps

1. Test all endpoints with different roles
2. Verify RBAC is working correctly
3. Check audit logs are being created
4. Test error scenarios
5. Verify organizational hierarchy access

---

*Happy Testing! 🚀*
