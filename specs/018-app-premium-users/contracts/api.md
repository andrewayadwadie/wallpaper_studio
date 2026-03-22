# API Contracts: App Premium Users

**Feature**: 018-app-premium-users
**Date**: 2026-03-22
**Base URL**: `http://localhost:3001/api/v1`

All responses follow the standard envelope: `{ success: boolean, data: object | null, message: string }`

---

## Admin Endpoints (Protected: `verifyToken` + `verifyAdmin`)

### 1. List App Users

```
GET /apps/:appId/users?page=1&limit=20&search=&type=
```

**Query Parameters**:
| Param  | Type   | Required | Default | Description                        |
|--------|--------|----------|---------|------------------------------------|
| page   | number | No       | 1       | Page number (min 1)                |
| limit  | number | No       | 20      | Items per page (min 1, max 50)     |
| search | string | No       | —       | Search by name or email (partial)  |
| type   | string | No       | —       | Filter by `GUEST` or `PREMIUM`     |

**Response 200**:
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "uuid",
        "name": "John Doe",
        "email": "john@example.com",
        "deviceId": "abc123",
        "userType": "PREMIUM",
        "createdAt": "2026-03-22T10:00:00Z",
        "updatedAt": "2026-03-22T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  },
  "message": "Users retrieved successfully"
}
```

---

### 2. Get Single App User

```
GET /apps/:appId/users/:userId
```

**Response 200**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "deviceId": "abc123",
    "userType": "PREMIUM",
    "createdAt": "2026-03-22T10:00:00Z",
    "updatedAt": "2026-03-22T10:00:00Z"
  },
  "message": "User retrieved successfully"
}
```

---

### 3. Create App User

```
POST /apps/:appId/users
Content-Type: application/json
```

**Request Body**:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "deviceId": "abc123",
  "userType": "PREMIUM"
}
```

| Field    | Type   | Required | Description                     |
|----------|--------|----------|---------------------------------|
| name     | string | Yes      | 1–100 characters                |
| email    | string | No       | Valid email, unique per app      |
| deviceId | string | Yes      | 1–255 characters                |
| userType | string | No       | `GUEST` (default) or `PREMIUM`  |

**Response 201**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "deviceId": "abc123",
    "userType": "PREMIUM",
    "createdAt": "2026-03-22T10:00:00Z",
    "updatedAt": "2026-03-22T10:00:00Z"
  },
  "message": "User created successfully"
}
```

**Error 409**: `{ "success": false, "data": null, "message": "Device ID already exists for this app" }`

---

### 4. Update App User

```
PATCH /apps/:appId/users/:userId
Content-Type: application/json
```

**Request Body** (all fields optional):
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "userType": "GUEST"
}
```

| Field    | Type   | Required | Description                    |
|----------|--------|----------|--------------------------------|
| name     | string | No       | 1–100 characters               |
| email    | string | No       | Valid email, unique per app     |
| userType | string | No       | `GUEST` or `PREMIUM`           |

**Response 200**:
```json
{
  "success": true,
  "data": { "...updated user object..." },
  "message": "User updated successfully"
}
```

---

### 5. Delete App User

```
DELETE /apps/:appId/users/:userId
```

**Response 200**:
```json
{
  "success": true,
  "data": null,
  "message": "User deleted successfully"
}
```

---

## Mobile Endpoints (Public — no admin auth)

### 6. Register / Login (Get Token)

```
POST /mobile/apps/:appId/users/register
Content-Type: application/json
```

**Request Body**:
```json
{
  "deviceId": "abc123-device-id",
  "name": "Optional Name",
  "email": "optional@email.com"
}
```

| Field    | Type   | Required | Description                     |
|----------|--------|----------|---------------------------------|
| deviceId | string | Yes      | 1–255 characters, device ID     |
| name     | string | No       | 1–100 characters                |
| email    | string | No       | Valid email format               |

**Response 200** (existing user, fresh token):
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "name": "Optional Name",
      "email": null,
      "deviceId": "abc123-device-id",
      "userType": "GUEST",
      "createdAt": "2026-03-22T10:00:00Z"
    },
    "token": "a1b2c3d4e5f6...64hex"
  },
  "message": "User registered successfully"
}
```

**Response 201** (new user created):
Same shape as 200, status code 201.

**Notes**:
- If `deviceId` already exists for this app, return existing user + new token (old token invalidated).
- If new, create GUEST user + issue token.
- Token is returned in plain text. Server stores SHA-256 hash only.

---

### 7. Check User Status (Verify Token)

```
GET /mobile/users/me
X-User-Token: a1b2c3d4e5f6...64hex
```

**Response 200**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "deviceId": "abc123",
    "userType": "PREMIUM",
    "appId": "app-uuid",
    "createdAt": "2026-03-22T10:00:00Z"
  },
  "message": "User status retrieved"
}
```

**Error 401**: `{ "success": false, "data": null, "message": "Invalid or expired token" }`

---

### 8. Existing Mobile Endpoints — Token Augmentation

All existing mobile endpoints accept an optional `X-User-Token` header.

**When valid token provided**, response data gains a `user` field:
```json
{
  "success": true,
  "data": {
    "...existing response fields...",
    "user": {
      "id": "uuid",
      "name": "John Doe",
      "userType": "PREMIUM"
    }
  },
  "message": "..."
}
```

**When no token or invalid token**, response is unchanged (no `user` field, no error).

**Affected endpoints**:
- `GET /mobile/apps` (list apps)
- `GET /mobile/apps/:appId` (get app)
- `GET /mobile/apps/:appId/categories/:categoryId/content` (get content)
- `GET /mobile/apps/:appId/categories/:categoryId/classifications` (get classifications)
