# Data Model: Professional Postman Collections

**Feature**: 009-postman-collections
**Date**: 2026-03-11

## Overview

This document describes the data entities, relationships, and validation rules relevant to the Postman collections feature. The collections document existing backend endpoints and introduce new admin user management endpoints.

---

## Database Entities (Prisma Models)

### 1. User

**Purpose**: Represents admin users in the system.

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID (PK) | Auto-generated | Unique identifier |
| `email` | String | Unique, Email format | User's email address |
| `passwordHash` | String | Required | Bcrypt hash of password (never returned in API) |
| `role` | Enum | Default: ADMIN | User's role (currently only ADMIN) |
| `failedLoginAttempts` | Int | Default: 0 | Track failed attempts for lockout |
| `lockedUntil` | DateTime? | Nullable | Timestamp for account lockout |
| `createdAt` | DateTime | Auto | Account creation timestamp |
| `updatedAt` | DateTime | Auto | Last update timestamp |

**Relationships**:
- `refreshTokens` → RefreshToken[] (One-to-Many)
- `generatedImages` → GeneratedImage[] (One-to-Many)
- `imageAssignments` → ImageAssignment[] (One-to-Many)
- `uploadedImages` → UploadedImage[] (One-to-Many)

**Table**: `users`

**Validation Rules** (API Layer):
- Email must be valid format and unique
- Password must meet complexity requirements (see Password DTOs below)

---

### 2. RefreshToken

**Purpose**: Stores hashed refresh tokens for token rotation.

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID (PK) | Auto-generated | Unique identifier |
| `userId` | UUID (FK) | Required | Reference to User |
| `tokenHash` | String | Unique | SHA-256 hash of refresh token |
| `expiresAt` | DateTime | Required | Token expiration timestamp |
| `revokedAt` | DateTime? | Nullable | Timestamp when token was revoked |
| `createdAt` | DateTime | Auto | Token creation timestamp |

**Relationships**:
- `user` → User (Many-to-One)

**Table**: `refresh_tokens`

**Validation Rules**:
- Token rotation enforced: New refresh token invalidates previous tokens
- Tokens expire after 7 days (configurable via env)

---

### 3. App

**Purpose**: Represents wallpaper apps (e.g., Nature Wallpapers, Abstract Art).

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID (PK) | Auto-generated | Unique identifier |
| `name` | String | Max 100, Unique | App display name |
| `description` | String? | Max 500, Optional | App description |
| `platform` | Enum | Default: BOTH | Target platform (ANDROID, IOS, BOTH) |
| `createdAt` | DateTime | Auto | Creation timestamp |
| `updatedAt` | DateTime | Auto | Last update timestamp |

**Relationships**:
- `categories` → Category[] (One-to-Many)

**Table**: `apps`

**Validation Rules**:
- Name must be unique across all apps
- Platform must be one of: ANDROID, IOS, BOTH

---

### 4. Category

**Purpose**: Represents categories within an app (e.g., Landscapes, Wildlife).

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID (PK) | Auto-generated | Unique identifier |
| `name` | String | Max 100 | Category name |
| `appId` | UUID (FK) | Required | Reference to App |
| `displayOrder` | Int | Default: 0 | Order for display (ascending) |
| `createdAt` | DateTime | Auto | Creation timestamp |
| `updatedAt` | DateTime | Auto | Last update timestamp |

**Relationships**:
- `app` → App (Many-to-One)
- `imageAssignments` → ImageAssignment[] (One-to-Many)
- `uploadedImages` → UploadedImage[] (One-to-Many)

**Table**: `categories`

**Validation Rules**:
- Category name must be unique within an app
- DisplayOrder determines sorting (lower = first)

---

### 5. ImageAssignment

**Purpose**: Represents images assigned from external sources (e.g., Unsplash).

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID (PK) | Auto-generated | Unique identifier |
| `unsplashId` | String | Max 50 | External source image ID |
| `imageUrl` | String | Required | Full-size image URL |
| `thumbUrl` | String | Required | Thumbnail image URL |
| `photographerName` | String | Max 200 | Photographer attribution |
| `photographerUrl` | String | Required | Photographer profile URL |
| `description` | String? | Max 1000, Optional | Image description |
| `width` | Int | Required | Image width in pixels |
| `height` | Int | Required | Image height in pixels |
| `isTopRated` | Boolean | Default: false | Flag for top-rated images |
| `categoryId` | UUID (FK) | Required | Reference to Category |
| `assignedById` | UUID (FK) | Required | Admin who assigned this image |
| `assignedAt` | DateTime | Auto | Assignment timestamp |

**Relationships**:
- `category` → Category (Many-to-One)
- `assignedBy` → User (Many-to-One)

**Table**: `image_assignments`

**Validation Rules**:
- UnsplashId + CategoryId must be unique (prevent duplicates)
- `isTopRated` flag used for filtering top-rated images

---

### 6. UploadedImage

**Purpose**: Represents images uploaded directly by users.

**Fields**:
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID (PK) | Auto-generated | Unique identifier |
| `userId` | UUID (FK) | Required | User who uploaded |
| `categoryId` | UUID (FK) | Required | Reference to Category |
| `storageUrl` | String | Required | Full-size storage URL |
| `thumbUrl` | String | Required | Thumbnail storage URL |
| `mimeType` | String | Max 100 | MIME type (e.g., image/jpeg) |
| `sizeBytes` | Int | Required | File size in bytes |
| `isTopRated` | Boolean | Default: false | Flag for top-rated images |
| `source` | String | Default: "upload" | Image source label |
| `createdAt` | DateTime | Auto | Upload timestamp |

**Relationships**:
- `user` → User (Many-to-One)
- `category` → Category (Many-to-One)

**Table**: `uploaded_images`

**Validation Rules**:
- `isTopRated` flag used for filtering top-rated images
- `source` field used to distinguish between image sources

---

## DTOs and Validation Schemas (Zod)

### Register Admin DTO

**Purpose**: Input for creating a new admin user.

**Schema**:
```typescript
const passwordSchema = z.string()
  .min(12, "Password must be at least 12 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character");

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address").toLowerCase(),
  password: passwordSchema,
});
```

**Validation Rules**:
- Name: Minimum 2 characters
- Email: Valid email format, converted to lowercase, must be unique
- Password: Minimum 12 characters, uppercase, lowercase, number, special character

**Error Response** (400):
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

---

### Update Credentials DTO

**Purpose**: Input for updating authenticated user's credentials.

**Schema**:
```typescript
const updateCredentialsSchema = z.object({
  email: z.string().email("Invalid email address").optional(),
  password: passwordSchema.optional(),
}).refine(data => data.email !== undefined || data.password !== undefined, {
  message: "At least one field (email or password) must be provided",
});
```

**Validation Rules**:
- Email: Valid format, converted to lowercase, unique (if provided)
- Password: Same complexity rules as register (if provided)
- At least one field (email or password) must be provided

**Error Response** (400):
```json
{
  "success": false,
  "data": null,
  "message": "At least one field (email or password) must be provided"
}
```

---

### Login DTO

**Purpose**: Input for admin login.

**Schema**:
```typescript
const loginSchema = z.object({
  email: z.string().email("Invalid email address").toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});
```

**Validation Rules**:
- Email: Valid format, converted to lowercase
- Password: Minimum 8 characters (login allows weaker passwords than registration)

**Response** (200):
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "email": "admin@example.com",
      "role": "ADMIN"
    }
  },
  "message": "Login successful"
}
```

---

## Postman Collection Entities

### Mobile App Collection Structure

```
mobile-app-collection.json
├── Info
│   ├── Name: "Wallpaper Studio - Mobile App API"
│   ├── Description: "Read-only API for mobile app developers..."
│   └── Schema: v2.1.0
├── Variables
│   ├── baseUrl: "http://localhost:3001"
│   ├── appId: [example UUID]
│   ├── categoryId: [example UUID]
│   └── accessToken: [placeholder]
└── Items (Folders)
    ├── Apps
    │   ├── GET All Apps
    │   └── GET Single App
    ├── Categories
    │   ├── GET App Categories
    │   └── GET Category Detail
    └── Images
        ├── GET Category Images (Paginated)
        └── GET Top Rated Images
```

---

### Admin User Management Collection Structure

```
admin-user-management.json
├── Info
│   ├── Name: "Wallpaper Studio - Admin User Management"
│   ├── Description: "Admin CRUD operations for user management..."
│   └── Schema: v2.1.0
├── Variables
│   ├── baseUrl: "http://localhost:3001"
│   ├── accessToken: [placeholder]
│   ├── refreshToken: [placeholder]
│   └── targetUserId: [example UUID]
└── Items (Folders)
    ├── Auth
    │   ├── POST Admin Login
    │   ├── POST Token Refresh
    │   └── POST Logout
    └── User CRUD
        ├── POST Register Admin
        ├── PATCH Edit Credentials
        └── DELETE Admin
```

---

## API Response Envelope

**Standard Format** (All endpoints):

```typescript
interface ApiResponse<T = unknown> {
  success: boolean;
  data: T | null;
  message: string;
}
```

**Examples**:

Success (200):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Nature Wallpapers",
    "platform": "BOTH"
  },
  "message": "App retrieved successfully"
}
```

Error (400):
```json
{
  "success": false,
  "data": null,
  "message": "Validation failed",
  "errors": [...]
}
```

Error (401):
```json
{
  "success": false,
  "data": null,
  "message": "Unauthorized: Invalid or expired token"
}
```

Error (403):
```json
{
  "success": false,
  "data": null,
  "message": "Forbidden: Admin role required"
}
```

Error (404):
```json
{
  "success": false,
  "data": null,
  "message": "Resource not found"
}
```

Error (409):
```json
{
  "success": false,
  "data": null,
  "message": "Email already in use"
}
```

---

## Test Data Seeding Schema

**Purpose**: Populate database with sample data for Postman collection testing.

**Seed Data Relationships**:
```
Apps (3)
  └── Categories (2-3 per app)
       └── Images (10-15 per category)
```

**Sample IDs** (Hardcoded for consistency):
- Apps: `550e8400-e29b-41d4-a716-446655440001` to `...003`
- Categories: `660e8400-e29b-41d4-a716-446655440001` to `...009`
- Images: `770e8400-e29b-41d4-a716-446655440001` to `...045`

**File**: `backend/postman/seed-test-data.sql`

---

## Entity Relationships Diagram

```
User (Admin)
  ├─→ RefreshToken[] (Many-to-One)
  ├─→ ImageAssignment[] (assignedBy)
  └─→ UploadedImage[] (uploadedBy)

App
  └─→ Category[] (One-to-Many)

Category
  ├─→ ImageAssignment[] (One-to-Many)
  └─→ UploadedImage[] (One-to-Many)

ImageAssignment
  ├─→ Category (Many-to-One)
  └─→ User (assignedBy) (Many-to-One)

UploadedImage
  ├─→ Category (Many-to-One)
  └─→ User (uploadedBy) (Many-to-One)
```

---

## State Transitions

### User Lifecycle

1. **Created**: Via `POST /api/v1/auth/register` (admin-only)
2. **Credentials Updated**: Via `PATCH /api/v1/auth/me` (authenticated user)
3. **Deleted**: Via `DELETE /api/v1/auth/users/:userId` (admin-only, cannot delete self)
4. **Locked**: After 5 failed login attempts (until `lockedUntil` expires)

### Token Lifecycle

1. **Access Token**: Created on login, expires after 15 minutes
2. **Refresh Token**: Created on login, expires after 7 days, rotated on every refresh
3. **Revoked**: Refresh token marked as revoked when user logs out or new token issued

---

## Indexes and Performance

**Database Indexes** (from Prisma schema):
- `users.email`: Unique index for fast login lookup
- `refresh_tokens.userId`, `refresh_tokens.tokenHash`: Fast token validation
- `apps.name`: Unique index for app lookup
- `categories.appId`, `categories.displayOrder`: Fast category queries with sorting
- `image_assignments.categoryId`, `image_assignments.isTopRated`: Fast image filtering
- `uploaded_images.categoryId`, `uploaded_images.userId`: Fast image queries

**Pagination**: All list endpoints support `page` (default: 1) and `limit` (default: 20, max: 100) query parameters.

---

## Security Considerations

1. **Password Storage**: Never return `passwordHash` in API responses
2. **Token Rotation**: Refresh tokens are rotated on every use to prevent replay attacks
3. **Self-Deletion Prevention**: Admin cannot delete their own account (409 Conflict)
4. **Rate Limiting**: All public endpoints rate-limited via Redis (100 req/min/IP)
5. **CORS**: Explicit allowlist, no wildcard origins in production
6. **Input Sanitization**: All user inputs validated via Zod, no raw SQL queries

---

## Next Steps

1. Implement new auth endpoints in `backend/src/modules/auth/`
2. Create Postman collection JSON files in `backend/postman/`
3. Create test data seeding script
4. Generate task breakdown via `/speckit.tasks`
