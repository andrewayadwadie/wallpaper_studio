# Research: Professional Postman Collections

**Feature**: 009-postman-collections
**Date**: 2026-03-11

## Overview

This document consolidates research findings for creating professional Postman collections documenting the Wallpaper Studio backend API. Research covers Postman collection structure, test scripts, test data seeding, password validation implementation, and API documentation best practices.

---

## 1. Postman Collection Structure Best Practices

### Decision: Use Postman v2.1 Collection Format

**Rationale**:
- v2.1 is the current stable format with full feature support
- Enables folder organization, variables, test scripts, and example responses
- Widely supported by Postman apps and import/export workflows
- Supports Postman CLI and Newman for automated testing

**Alternatives Considered**:
- **v1.0**: Deprecated, lacks folder support and test scripts
- **OpenAPI (Swagger)**: Better for code generation, but Postman collections are more developer-friendly for manual exploration

### Collection Organization Pattern

```
Collection
├── Folder: Mobile App
│   ├── Folder: Apps
│   │   ├── Request: GET All Apps
│   │   └── Request: GET Single App
│   ├── Folder: Categories
│   │   ├── Request: GET App Categories
│   │   └── Request: GET Category Detail
│   └── Folder: Images
│       ├── Request: GET Category Images (Paginated)
│       └── Request: GET Top Rated Images
└── Folder: Admin User Management
    ├── Folder: Auth
    │   ├── Request: POST Admin Login
    │   ├── Request: POST Token Refresh
    │   └── Request: POST Logout
    └── Folder: User CRUD
        ├── Request: POST Register Admin
        ├── Request: PATCH Edit Credentials
        └── Request: DELETE Admin
```

### Environment Variables

Pre-populated with example values to enable immediate testing:

```json
{
  "baseUrl": "http://localhost:3001",
  "appId": "550e8400-e29b-41d4-a716-446655440000",
  "categoryId": "660e8400-e29b-41d4-a716-446655440000",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "targetUserId": "770e8400-e29b-41d4-a716-446655440000"
}
```

**Best Practice**: Use `baseUrl` variable consistently across all requests to enable easy environment switching (dev, staging, prod).

---

## 2. Postman Test Scripts for Auto-Capturing Values

### Decision: Use pm.test() and pm.environment.set() for Variable Capture

**Rationale**:
- Postman's test script API is well-documented and stable
- Environment variables persist across requests in the collection
- Enables zero-copy workflows for developers

**Pattern: Capturing ID from First Item in Array**

```javascript
// After request completes, capture first item's ID
pm.test("Capture appId from response", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.be.an('array').that.is.not.empty;

    const appId = response.data[0].id;
    pm.environment.set("appId", appId);

    console.log("Captured appId:", appId);
});
```

**Pattern: Capturing Token from Login Response**

```javascript
// After login, capture access and refresh tokens
pm.test("Capture tokens from login response", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.have.property('accessToken');
    pm.expect(response.data).to.have.property('refreshToken');

    pm.environment.set("accessToken", response.data.accessToken);
    pm.environment.set("refreshToken", response.data.refreshToken);

    console.log("Tokens captured successfully");
});
```

**Pattern: Capturing ID from Single Item Response**

```javascript
// After creating or fetching single item, capture its ID
pm.test("Capture ID from response", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.have.property('id');

    pm.environment.set("targetUserId", response.data.id);

    console.log("Captured targetUserId:", response.data.id);
});
```

### Error Handling in Test Scripts

```javascript
pm.test("Response has correct envelope structure", function () {
    const response = pm.response.json();

    // Validate API envelope: { success, data, message }
    pm.expect(response).to.have.property('success');
    pm.expect(response).to.have.property('data');
    pm.expect(response).to.have.property('message');

    // Check success status based on expected response code
    const isSuccess = pm.response.code >= 200 && pm.response.code < 300;
    pm.expect(response.success).to.eql(isSuccess);
});
```

---

## 3. Test Data Seeding for PostgreSQL/Prisma

### Decision: Use SQL Seed Script with UUID Primary Keys

**Rationale**:
- SQL seed scripts are database-agnostic and can be run via psql or Prisma
- Hardcoded UUIDs ensure consistency across environments
- Seed data can be version-controlled and easily regenerated

**Seed Script Structure** (`backend/postman/seed-test-data.sql`)

```sql
-- Reset test data (optional: comment out if preserving data)
TRUNCATE TABLE "Image" CASCADE;
TRUNCATE TABLE "Category" CASCADE;
TRUNCATE TABLE "App" CASCADE;

-- Insert test apps
INSERT INTO "App" ("id", "name", "platform", "description", "isActive", "createdAt", "updatedAt") VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Nature Wallpapers', 'ios', 'Beautiful nature photography wallpapers', true, NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655440002', 'Abstract Art', 'android', 'Modern abstract art collection', true, NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655440003', 'Minimalist Designs', 'both', 'Clean minimalist wallpapers', true, NOW(), NOW());

-- Insert test categories for Nature Wallpapers app
INSERT INTO "Category" ("id", "appId", "name", "displayOrder", "imageCount", "isActive", "createdAt", "updatedAt") VALUES
('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'Landscapes', 1, 15, true, NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', 'Wildlife', 2, 12, true, NOW(), NOW()),
('660e8400-e29b-41d4-a716-446655440003', 'Flowers', 3, 10, true, NOW(), NOW());

-- Insert test images (sample)
INSERT INTO "Image" ("id", "categoryId", "url", "thumbUrl", "source", "isTopRated", "isActive", "createdAt", "updatedAt") VALUES
('770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', 'https://example.com/images/1.jpg', 'https://example.com/thumbs/1.jpg', 'unsplash', true, true, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440001', 'https://example.com/images/2.jpg', 'https://example.com/thumbs/2.jpg', 'unsplash', false, true, NOW(), NOW()),
('770e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440001', 'https://example.com/images/3.jpg', 'https://example.com/thumbs/3.jpg', 'pexels', true, true, NOW(), NOW());
```

**Alternative Considered**: Prisma seed file
- **Rejected**: Requires Node.js runtime and Prisma client, adds complexity
- **SQL script** is simpler and can be run with existing psql workflow

### Running the Seed Script

```bash
# Option 1: Via psql
psql $DATABASE_URL < backend/postman/seed-test-data.sql

# Option 2: Via Prisma (if preferred)
npx prisma db seed --file backend/postman/seed-test-data.sql
```

---

## 4. Password Complexity Validation Implementation

### Decision: Zod Schema for Validation

**Rationale**:
- Consistent with existing auth module patterns
- Runtime validation ensures security before persistence
- Error messages can be internationalized if needed
- Type-safe via `z.infer<>`

**Zod Schema Implementation**

```typescript
import { z } from 'zod';

// Password complexity schema
export const passwordSchema = z.string()
  .min(12, "Password must be at least 12 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character");

// Register DTO schema
export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: passwordSchema,
});

// Update credentials DTO schema (password optional)
export const updateCredentialsSchema = z.object({
  email: z.string().email("Invalid email address").optional(),
  password: passwordSchema.optional(),
}).refine(data => data.email !== undefined || data.password !== undefined, {
  message: "At least one field (email or password) must be provided",
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type UpdateCredentialsInput = z.infer<typeof updateCredentialsSchema>;
```

**Error Response Format**

```json
{
  "success": false,
  "data": null,
  "message": "Validation failed",
  "errors": [
    {
      "field": "password",
      "message": "Password must contain at least one special character"
    }
  ]
}
```

**Alternatives Considered**:
- **Regular expressions in service layer**: Less reusable, harder to test
- **Separate validation library**: Adds dependency, Zod already in stack

### Self-Deletion Prevention

```typescript
// In service layer
async deleteUser(userId: string, requestingUserId: string): Promise<void> {
  if (userId === requestingUserId) {
    throw new AppError(
      'Cannot delete your own account',
      409,
      'SELF_DEletion_FORBIDDEN'
    );
  }

  await this.userRepository.delete(userId);
}
```

---

## 5. API Documentation Standards for Postman Collections

### Decision: Comprehensive Request Descriptions with Example Responses

**Rationale**:
- Enables self-service API exploration
- Reduces support burden on backend team
- Provides contract documentation for frontend integration

**Request Description Template**

```
Purpose:
  [One sentence describing what this endpoint does]

Parameters:
  Path:
    - id (UUID): Unique identifier of the resource
  Query:
    - page (number, optional): Page number for pagination (default: 1)
    - limit (number, optional): Items per page (default: 20, max: 100)
  Headers:
    - Authorization (required): Bearer token for authenticated requests

Request Body:
  [JSON structure if applicable]

Response Codes:
  - 200 OK: Successful request
  - 400 Bad Request: Invalid parameters or validation error
  - 401 Unauthorized: Missing or invalid authentication token
  - 403 Forbidden: Insufficient permissions
  - 404 Not Found: Resource does not exist
  - 409 Conflict: Operation conflicts with current state (e.g., duplicate email, self-deletion)

Response Shape:
  {
    "success": boolean,
    "data": <resource object or array>,
    "message": string
  }

Example Response:
  [JSON example showing actual response data]
```

### Example: GET All Apps

```
Purpose:
  Retrieves a list of all apps in the system.

Parameters:
  Query:
    - platform (string, optional): Filter by platform ('ios', 'android', 'both')
    - page (number, optional): Page number (default: 1)
    - limit (number, optional): Items per page (default: 20, max: 100)

Response Codes:
  - 200 OK: List of apps returned successfully

Response Shape:
  {
    "success": true,
    "data": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440001",
        "name": "Nature Wallpapers",
        "platform": "ios",
        "categoryCount": 3,
        "isActive": true,
        "createdAt": "2026-03-11T10:00:00Z"
      }
    ],
    "message": "Apps retrieved successfully"
  }

Test Script:
  - Captures first app's ID into appId environment variable
```

### Example: POST Register Admin

```
Purpose:
  Creates a new admin user account. Requires existing admin authentication.

Parameters:
  Headers:
    - Authorization (required): Bearer token with admin role
  Body:
    {
      "name": "Admin User",
      "email": "admin@example.com",
      "password": "SecurePass123!"
    }

Password Requirements:
  - Minimum 12 characters
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
  - At least one special character

Response Codes:
  - 201 Created: Admin account created successfully
  - 400 Bad Request: Validation error (invalid email, weak password)
  - 401 Unauthorized: Missing or invalid token
  - 403 Forbidden: Non-admin user attempting to register
  - 409 Conflict: Email already exists

Response Shape:
  {
    "success": true,
    "data": {
      "id": "770e8400-e29b-41d4-a716-446655440001",
      "name": "Admin User",
      "email": "admin@example.com",
      "role": "admin",
      "createdAt": "2026-03-11T10:00:00Z"
    },
    "message": "Admin account created successfully"
  }

Test Script:
  - Captures new admin's ID into targetUserId environment variable
```

---

## 6. Postman Collection File Format

### Decision: Single JSON File per Collection

**Rationale**:
- Easy to version control
- Simple to import/export
- Can be shared via Git, email, or download link
- Compatible with Postman CLI (newman) for automated testing

**File Naming**:
- `mobile-app-collection.json` - Mobile App API collection
- `admin-user-management.json` - Admin User Management collection

**Collection Metadata**

```json
{
  "info": {
    "name": "Wallpaper Studio - Mobile App API",
    "description": "Read-only API for mobile app developers to browse wallpapers, apps, and categories.",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    "_postman_id": "auto-generated-by-postman"
  },
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:3001",
      "type": "string"
    },
    {
      "key": "appId",
      "value": "550e8400-e29b-41d4-a716-446655440001",
      "type": "string"
    },
    {
      "key": "categoryId",
      "value": "660e8400-e29b-41d4-a716-446655440001",
      "type": "string"
    },
    {
      "key": "accessToken",
      "value": "",
      "type": "string"
    }
  ],
  "item": [...]
}
```

---

## 7. Backend Implementation Patterns

### Decision: Extend Existing Auth Module

**Rationale**:
- Consistent with current architecture
- Reuses existing middleware and utilities
- Minimal code duplication

**Auth Module Structure**

```
backend/src/modules/auth/
├── routes.ts              # ADD: register, patch /me, delete /users/:userId
├── controller.ts          # ADD: new endpoint handlers
├── service.ts             # ADD: register, update, delete logic
├── schemas.ts             # ADD: register DTO, update DTO validation
└── types.ts               # Existing: error types, auth types
```

**Route Registration Pattern**

```typescript
// backend/src/modules/auth/routes.ts

import { FastifyInstance } from 'fastify';
import { authController } from './controller';
import { verifyToken } from '../../shared/middleware/auth';
import { verifyAdmin } from '../../shared/middleware/auth';

export async function authRoutes(fastify: FastifyInstance) {
  // Existing routes
  fastify.post('/login', authController.login);
  fastify.post('/refresh', authController.refreshToken);
  fastify.post('/logout', authController.logout);

  // New routes
  fastify.post('/register', {
    preHandler: [verifyToken, verifyAdmin],
    handler: authController.register
  });

  fastify.patch('/me', {
    preHandler: [verifyToken],
    handler: authController.updateCredentials
  });

  fastify.delete('/users/:userId', {
    preHandler: [verifyToken, verifyAdmin],
    handler: authController.deleteUser
  });
}
```

**Controller Pattern**

```typescript
// backend/src/modules/auth/controller.ts

import { FastifyRequest, FastifyReply } from 'fastify';
import { authService } from './service';
import { registerSchema, updateCredentialsSchema } from './schemas';

export const authController = {
  // Existing methods...

  async register(req: FastifyRequest, reply: FastifyReply) {
    const input = registerSchema.parse(req.body);
    const user = await authService.register(input);
    return reply.status(201).send({
      success: true,
      data: user,
      message: 'Admin account created successfully'
    });
  },

  async updateCredentials(req: FastifyRequest, reply: FastifyReply) {
    const input = updateCredentialsSchema.parse(req.body);
    const userId = (req.user as any).id; // From verifyToken
    const user = await authService.updateCredentials(userId, input);
    return reply.status(200).send({
      success: true,
      data: user,
      message: 'Credentials updated successfully'
    });
  },

  async deleteUser(req: FastifyRequest, reply: FastifyReply) {
    const { userId } = req.params as { userId: string };
    const requestingUserId = (req.user as any).id; // From verifyToken
    await authService.deleteUser(userId, requestingUserId);
    return reply.status(204).send();
  }
};
```

---

## Summary of Decisions

| Decision | Rationale |
|----------|-----------|
| Postman v2.1 collection format | Stable, full feature support, widely compatible |
| Folder organization by functional area | Logical grouping, easy navigation |
| Pre-populated environment variables | Immediate testing, zero-config experience |
| Test scripts with pm.test() and pm.environment.set() | Built-in Postman API, persistent variables |
| SQL seed script with hardcoded UUIDs | Database-agnostic, version-controlled, consistent |
| Zod schema for password validation | Consistent with existing patterns, type-safe |
| Comprehensive request descriptions | Self-service API exploration, reduced support |
| Single JSON file per collection | Easy version control, simple sharing |
| Extend existing auth module | Consistent architecture, minimal duplication |

All decisions align with the Wallpaper Studio constitution principles:
- **Clean Layered Architecture**: Routes → Controller → Service pattern
- **Type-Safety**: Zod validation, TypeScript throughout
- **Security by Default**: Password complexity, auth middleware, error handling
- **Observability**: Error logging, consistent API envelope
- **Localization**: Not applicable to API documentation

---

## Next Steps

1. **Phase 1**: Generate data-model.md documenting entities and relationships
2. **Phase 1**: Define API contracts in contracts/ directory
3. **Phase 1**: Create quickstart.md for developers
4. **Phase 1**: Update agent context file
5. **Phase 2**: Generate detailed task breakdown via `/speckit.tasks`
