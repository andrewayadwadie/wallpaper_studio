# API Contracts

**Feature**: 009-postman-collections
**Date**: 2026-03-11

## Overview

This document defines the API contracts for the Wallpaper Studio backend, including existing endpoints documented in Postman collections and new admin user management endpoints.

---

## Base URL

```
{{baseUrl}}
```

Default: `http://localhost:3001`

---

## Authentication

All protected endpoints require a Bearer token in the `Authorization` header:

```
Authorization: Bearer {{accessToken}}
```

Tokens are obtained via the login endpoint or token refresh endpoint.

---

## Response Envelope

All API responses follow this standard format:

```typescript
interface ApiResponse<T = unknown> {
  success: boolean;
  data: T | null;
  message: string;
  errors?: ValidationError[];
}
```

---

## Mobile App API Endpoints

### GET /api/v1/apps

**Purpose**: Retrieve all apps with optional filtering.

**Authentication**: Not required (public endpoint)

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `platform` | string | No | - | Filter by platform: `android`, `ios`, `both` |
| `page` | number | No | 1 | Page number for pagination |
| `limit` | number | No | 20 | Items per page (max: 100) |

**Success Response (200)**:
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "name": "Nature Wallpapers",
      "platform": "both",
      "categoryCount": 3,
      "isActive": true,
      "createdAt": "2026-03-11T10:00:00Z"
    }
  ],
  "message": "Apps retrieved successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Invalid query parameters (e.g., negative page, limit > 100)
- `500 Internal Server Error`: Database error

---

### GET /api/v1/apps/:id

**Purpose**: Retrieve a single app by ID.

**Authentication**: Not required (public endpoint)

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | UUID | Yes | App identifier |

**Success Response (200)**:
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "name": "Nature Wallpapers",
    "description": "Beautiful nature photography wallpapers",
    "platform": "both",
    "categoryCount": 3,
    "isActive": true,
    "createdAt": "2026-03-11T10:00:00Z",
    "updatedAt": "2026-03-11T10:00:00Z"
  },
  "message": "App retrieved successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Invalid UUID format
- `404 Not Found`: App does not exist

---

### GET /api/v1/apps/:appId/categories

**Purpose**: Retrieve all categories for a specific app, ordered by display order.

**Authentication**: Not required (public endpoint)

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `appId` | UUID | Yes | App identifier |

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `page` | number | No | 1 | Page number for pagination |
| `limit` | number | No | 20 | Items per page (max: 100) |

**Success Response (200)**:
```json
{
  "success": true,
  "data": [
    {
      "id": "660e8400-e29b-41d4-a716-446655440001",
      "name": "Landscapes",
      "appId": "550e8400-e29b-41d4-a716-446655440001",
      "displayOrder": 1,
      "imageCount": 15,
      "isActive": true,
      "createdAt": "2026-03-11T10:00:00Z"
    }
  ],
  "message": "Categories retrieved successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Invalid UUID or query parameters
- `404 Not Found`: App does not exist

---

### GET /api/v1/categories/:id

**Purpose**: Retrieve a single category by ID.

**Authentication**: Not required (public endpoint)

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | UUID | Yes | Category identifier |

**Success Response (200)**:
```json
{
  "success": true,
  "data": {
    "id": "660e8400-e29b-41d4-a716-446655440001",
    "name": "Landscapes",
    "appId": "550e8400-e29b-41d4-a716-446655440001",
    "displayOrder": 1,
    "imageCount": 15,
    "isActive": true,
    "createdAt": "2026-03-11T10:00:00Z",
    "updatedAt": "2026-03-11T10:00:00Z"
  },
  "message": "Category retrieved successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Invalid UUID format
- `404 Not Found`: Category does not exist

---

### GET /api/v1/categories/:categoryId/images

**Purpose**: Retrieve paginated images for a category.

**Authentication**: Not required (public endpoint)

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `categoryId` | UUID | Yes | Category identifier |

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `page` | number | No | 1 | Page number for pagination |
| `limit` | number | No | 20 | Items per page (max: 100) |
| `isTopRated` | boolean | No | false | Filter by top-rated flag |

**Success Response (200)**:
```json
{
  "success": true,
  "data": [
    {
      "id": "770e8400-e29b-41d4-a716-446655440001",
      "categoryId": "660e8400-e29b-41d4-a716-446655440001",
      "url": "https://example.com/images/1.jpg",
      "thumbUrl": "https://example.com/thumbs/1.jpg",
      "source": "unsplash",
      "isTopRated": true,
      "width": 1920,
      "height": 1080,
      "createdAt": "2026-03-11T10:00:00Z"
    }
  ],
  "message": "Images retrieved successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Invalid UUID or query parameters
- `404 Not Found`: Category does not exist

---

## Admin User Management API Endpoints

### POST /api/v1/auth/login

**Purpose**: Authenticate an admin user and receive access/refresh tokens.

**Authentication**: Not required

**Request Body**:
```json
{
  "email": "admin@example.com",
  "password": "SecurePass123!"
}
```

**Validation Rules**:
- Email: Valid email format
- Password: Minimum 8 characters (login allows weaker passwords than registration)

**Success Response (200)**:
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

**Error Responses**:
- `400 Bad Request`: Validation error (invalid email, missing password)
- `401 Unauthorized`: Invalid credentials, account locked
- `429 Too Many Requests`: Too many failed login attempts

---

### POST /api/v1/auth/refresh

**Purpose**: Refresh an expired access token using a valid refresh token.

**Authentication**: Not required (refresh token in body)

**Request Body**:
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Success Response (200)**:
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Token refreshed successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Missing or invalid refresh token
- `401 Unauthorized`: Refresh token expired or revoked

---

### POST /api/v1/auth/logout

**Purpose**: Logout the authenticated user by revoking their refresh token.

**Authentication**: Required (Bearer token)

**Success Response (200)**:
```json
{
  "success": true,
  "data": null,
  "message": "Logged out successfully"
}
```

**Error Responses**:
- `401 Unauthorized`: Missing or invalid access token

---

### POST /api/v1/auth/register (NEW)

**Purpose**: Create a new admin user account. Requires admin authentication.

**Authentication**: Required (Bearer token with ADMIN role)

**Request Body**:
```json
{
  "name": "Admin User",
  "email": "new-admin@example.com",
  "password": "SecurePass123!"
}
```

**Password Requirements**:
- Minimum 12 characters
- At least one uppercase letter (A-Z)
- At least one lowercase letter (a-z)
- At least one number (0-9)
- At least one special character (e.g., !@#$%^&*)

**Success Response (201)**:
```json
{
  "success": true,
  "data": {
    "id": "770e8400-e29b-41d4-a716-446655440001",
    "name": "Admin User",
    "email": "new-admin@example.com",
    "role": "ADMIN",
    "createdAt": "2026-03-11T10:00:00Z"
  },
  "message": "Admin account created successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Validation error (invalid email, weak password)
- `401 Unauthorized`: Missing or invalid access token
- `403 Forbidden`: Non-admin user attempting to register
- `409 Conflict`: Email already exists

---

### PATCH /api/v1/auth/me (NEW)

**Purpose**: Update the authenticated user's own credentials (email and/or password).

**Authentication**: Required (Bearer token)

**Request Body**:
```json
{
  "email": "updated@example.com",
  "password": "NewSecurePass123!"
}
```

**Validation Rules**:
- Email: Valid format, unique (if provided)
- Password: Same complexity rules as registration (if provided)
- At least one field (email or password) must be provided

**Success Response (200)**:
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "updated@example.com",
    "role": "ADMIN",
    "updatedAt": "2026-03-11T10:05:00Z"
  },
  "message": "Credentials updated successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Validation error (invalid email, weak password, no fields provided)
- `401 Unauthorized`: Missing or invalid access token
- `409 Conflict`: Email already exists

---

### DELETE /api/v1/auth/users/:userId (NEW)

**Purpose**: Permanently delete an admin user account. Requires admin authentication.

**Authentication**: Required (Bearer token with ADMIN role)

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `userId` | UUID | Yes | User identifier to delete |

**Success Response (204)**: No content returned

**Error Responses**:
- `400 Bad Request`: Invalid UUID format
- `401 Unauthorized`: Missing or invalid access token
- `403 Forbidden`: Non-admin user attempting to delete
- `404 Not Found`: User does not exist
- `409 Conflict`: Attempting to delete own account ("Cannot delete your own account")

---

## Error Response Formats

### Validation Error (400)

```json
{
  "success": false,
  "data": null,
  "message": "Validation failed",
  "errors": [
    {
      "field": "password",
      "message": "Password must be at least 12 characters"
    },
    {
      "field": "email",
      "message": "Invalid email address"
    }
  ]
}
```

### Authentication Error (401)

```json
{
  "success": false,
  "data": null,
  "message": "Unauthorized: Invalid or expired token"
}
```

### Authorization Error (403)

```json
{
  "success": false,
  "data": null,
  "message": "Forbidden: Admin role required"
}
```

### Not Found (404)

```json
{
  "success": false,
  "data": null,
  "message": "Resource not found"
}
```

### Conflict (409)

```json
{
  "success": false,
  "data": null,
  "message": "Email already in use"
}
```

---

## Rate Limiting

All public endpoints are rate-limited:
- **Limit**: 100 requests per minute per IP address
- **Headers**: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

Rate limiting is enforced via Redis and backed by the `@fastify/rate-limit` middleware.

---

## CORS

Allowed origins (configurable via environment):
- `http://localhost:5173` (dev frontend)
- Additional origins can be configured via `CORS_ALLOWED_ORIGINS` env variable

Wildcard origins (`*`) are **not** allowed in production.

---

## Pagination

List endpoints support pagination:

**Query Parameters**:
- `page`: Page number (default: 1, minimum: 1)
- `limit`: Items per page (default: 20, minimum: 1, maximum: 100)

**Invalid Values**:
- Negative `page` or `limit`: `400 Bad Request`
- `limit` > 100: `400 Bad Request`
- `page` or `limit` = 0: `400 Bad Request`

**Response Headers**:
- `X-Page-Count`: Total number of pages
- `X-Total-Count`: Total number of items
- `X-Page-Current`: Current page number
- `X-Page-Size`: Items per page

---

## Security Headers

All responses include the following security headers (via Helmet):
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `Content-Security-Policy`: [configured policy]

---

## Versioning

API version is specified in the URL path: `/api/v1/`

Breaking changes will result in a new version (`/api/v2/`).

---

## OpenAPI Specification

A complete OpenAPI 3.0 specification will be generated from these contracts for:
- Import into other API clients
- Automatic client code generation
- API documentation portals

---

## Testing

All endpoints can be tested using the provided Postman collections:
- `mobile-app-collection.json` - Mobile App API
- `admin-user-management.json` - Admin User Management

Collections include pre-configured environment variables, test scripts, and example responses.

---

## Next Steps

1. Implement new auth endpoints in backend
2. Generate Postman collections from these contracts
3. Create test data seeding script
4. Validate contracts against implementation
