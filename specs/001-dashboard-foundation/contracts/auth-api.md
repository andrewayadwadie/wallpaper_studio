# API Contract: Authentication

**Module**: `auth`
**Base path**: `/api/v1/auth`
**Version**: v1
**Auth required**: None (these endpoints are public — they establish auth)

All responses use the standard envelope:
```json
{ "success": boolean, "data": object | null, "message": string }
```

---

## POST /api/v1/auth/login

Validates credentials, issues an access token (response body) and a refresh token (httpOnly cookie).

### Request

```
POST /api/v1/auth/login
Content-Type: application/json
```

**Body**:
```json
{
  "email": "admin@example.com",
  "password": "plaintext-password"
}
```

**Zod Schema** (`LoginRequestSchema`):
```ts
z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(8).max(128)
})
```

### Response — 200 OK

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid",
      "email": "admin@example.com",
      "role": "ADMIN"
    }
  },
  "message": "Login successful"
}
```

**Set-Cookie header** (httpOnly, Secure, SameSite=Strict, Path=/api/v1/auth):
```
Set-Cookie: refreshToken=<raw-token>; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth; Max-Age=604800
```

### Response — 401 Unauthorized (invalid credentials)

```json
{
  "success": false,
  "data": null,
  "message": "Invalid email or password"
}
```

### Response — 423 Locked (account locked)

```json
{
  "success": false,
  "data": {
    "lockedUntil": "2026-03-05T14:30:00.000Z",
    "remainingSeconds": 847
  },
  "message": "Account temporarily locked. Try again in 14 minutes."
}
```

### Response — 429 Too Many Requests (IP rate limit)

```json
{
  "success": false,
  "data": null,
  "message": "Too many requests. Please try again later."
}
```

### Response — 422 Unprocessable Entity (validation error)

```json
{
  "success": false,
  "data": {
    "errors": [
      { "field": "email", "message": "Invalid email address" }
    ]
  },
  "message": "Validation failed"
}
```

---

## POST /api/v1/auth/refresh

Silently renews the access token using the refresh token from the httpOnly cookie. Issues a new refresh token (rotation).

### Request

```
POST /api/v1/auth/refresh
Cookie: refreshToken=<raw-token>
```

No request body required.

### Response — 200 OK

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Token refreshed"
}
```

**Set-Cookie**: New refresh token cookie (same attributes, new value, rotated).

### Response — 401 Unauthorized (missing/expired/revoked cookie)

```json
{
  "success": false,
  "data": null,
  "message": "Session expired. Please log in again."
}
```

**Clears-Cookie**: `refreshToken` is cleared (Max-Age=0).

### Response — 401 Unauthorized (reuse detected — token family invalidated)

```json
{
  "success": false,
  "data": null,
  "message": "Session invalidated due to suspicious activity. Please log in again."
}
```

---

## POST /api/v1/auth/logout

Revokes the current refresh token and clears the cookie.

### Request

```
POST /api/v1/auth/logout
Authorization: Bearer <accessToken>
Cookie: refreshToken=<raw-token>
```

No request body required. Auth middleware (`verifyToken`) MUST be applied.

### Response — 200 OK

```json
{
  "success": true,
  "data": null,
  "message": "Logged out successfully"
}
```

**Clears-Cookie**: `refreshToken` cleared (Max-Age=0).

### Response — 401 Unauthorized (missing or invalid access token)

```json
{
  "success": false,
  "data": null,
  "message": "Authentication required"
}
```

---

## JWT Access Token Payload

```json
{
  "sub": "user-uuid",
  "email": "admin@example.com",
  "role": "ADMIN",
  "iat": 1741180800,
  "exp": 1741181700
}
```

- `exp - iat` = 900 seconds (15 minutes)
- Algorithm: `HS256`
- Secret: `JWT_ACCESS_SECRET` env variable (min 32 chars)
