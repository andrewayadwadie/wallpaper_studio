# Quickstart: App Premium Users

**Feature**: 018-app-premium-users
**Date**: 2026-03-22

## Prerequisites

- Docker containers running (PostgreSQL on port 5434, Redis on port 6379)
- Backend dependencies installed (`cd backend && npm install`)
- Frontend dependencies installed (`cd frontend && npm install`)
- Existing admin user (admin@example.com / Admin1234!)
- At least one app created in the dashboard

## Setup Steps

### 1. Apply Database Migration

```bash
cd backend
npx prisma migrate dev --name add_app_users
```

This creates the `app_users` table with `AppUserType` enum.

### 2. Generate Prisma Client

```bash
cd backend
npx prisma generate
```

### 3. Start Backend

```bash
cd backend
npm run dev
```

### 4. Start Frontend

```bash
cd frontend
npm run dev
```

## Verification Checklist

### Admin CRUD (Dashboard)

1. Log in at http://localhost:5173 with admin@example.com / Admin1234!
2. Go to Apps Management
3. Select an app → click "Users" tab
4. Create a new user (name, email, device ID, type: PREMIUM)
5. Verify user appears in list with PREMIUM badge
6. Edit user → change type to GUEST → verify badge changes
7. Delete user → confirm → verify removed from list
8. Search by name/email → verify filtering works
9. Filter by type (GUEST/PREMIUM) → verify correct results

### Mobile Registration (API)

```bash
# Register a new guest user
curl -X POST http://localhost:3001/api/v1/mobile/apps/<APP_ID>/users/register \
  -H "Content-Type: application/json" \
  -d '{"deviceId": "test-device-001"}'

# Save the returned token
TOKEN="<token from response>"
```

### Check Status (API)

```bash
# Check premium status
curl http://localhost:3001/api/v1/mobile/users/me \
  -H "X-User-Token: $TOKEN"

# Should return user profile with userType: "GUEST"
```

### Token on Existing Endpoints (API)

```bash
# Call existing mobile endpoint with token
curl http://localhost:3001/api/v1/mobile/apps/<APP_ID> \
  -H "X-User-Token: $TOKEN"

# Response should include "user" object with type

# Call without token — should work fine, no "user" field
curl http://localhost:3001/api/v1/mobile/apps/<APP_ID>
```

### Re-registration (Token Invalidation)

```bash
# Re-register same device
curl -X POST http://localhost:3001/api/v1/mobile/apps/<APP_ID>/users/register \
  -H "Content-Type: application/json" \
  -d '{"deviceId": "test-device-001"}'

# Save new token
NEW_TOKEN="<new token>"

# Old token should no longer work on /me
curl http://localhost:3001/api/v1/mobile/users/me \
  -H "X-User-Token: $TOKEN"
# → 401 Invalid token

# New token works
curl http://localhost:3001/api/v1/mobile/users/me \
  -H "X-User-Token: $NEW_TOKEN"
# → 200 with user profile
```

### Admin Upgrade Flow

1. In dashboard, find the user created via mobile registration (by device ID)
2. Edit → change type to PREMIUM → save
3. Call status check with token:
```bash
curl http://localhost:3001/api/v1/mobile/users/me \
  -H "X-User-Token: $NEW_TOKEN"
# → userType should now be "PREMIUM"
```

## Expected Postman Collection Updates

The following requests should be added to the Postman collection:

**App Users (Admin)** folder:
- List App Users
- Get App User
- Create App User
- Update App User
- Delete App User

**Mobile (Public)** folder additions:
- Register User
- Check User Status (Me)
