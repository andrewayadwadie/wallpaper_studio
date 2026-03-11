# Quickstart: Apps and Categories Management (SPEC 007)

## Prerequisites

- Docker containers running: `wallpaper-postgres` (port 5434) and `wallpaper-redis` (port 6379)
- Backend `.env` configured (copy from `.env.example`)
- Prisma migration applied (see Step 2 below)

---

## Step 1 — Stop dev servers before Prisma changes

```bash
# Kill any running node processes (prevents EPERM on Windows DLL)
powershell -Command "Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force"
```

---

## Step 2 — Apply the schema migration

```bash
cd backend
npx prisma migrate dev --name add_platform_displayorder_auditlog
npx prisma generate
```

If `migrate dev` fails due to DLL lock, re-run after stopping node processes (Step 1).

---

## Step 3 — Start backend

```bash
cd backend
npm run dev
# Expected: "Server listening on http://localhost:3001"
```

---

## Step 4 — Start frontend

```bash
cd frontend
npm run dev
# Expected: "Local: http://localhost:5173"
```

---

## Step 5 — Smoke test the API

### 5a. Get a token
```bash
curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin1234!"}' | jq .data.accessToken
```
Copy the token as `TOKEN`.

### 5b. Create an app
```bash
curl -s -X POST http://localhost:3001/api/v1/apps \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Nature App","platform":"both"}' | jq .
# Expected: 201, app object with id
```

### 5c. Create a category
```bash
APP_ID=<id from 5b>
curl -s -X POST http://localhost:3001/api/v1/apps/$APP_ID/categories \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Forests","displayOrder":1}' | jq .
# Expected: 201, category object
```

### 5d. Attempt duplicate app name (expect 409)
```bash
curl -s -X POST http://localhost:3001/api/v1/apps \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Nature App","platform":"ios"}' | jq .
# Expected: 409, DUPLICATE_APP_NAME
```

### 5e. Delete the app
```bash
curl -s -X DELETE http://localhost:3001/api/v1/apps/$APP_ID \
  -H "Authorization: Bearer $TOKEN" | jq .
# Expected: 200, message "App deleted"
```

---

## Step 6 — Verify frontend route

1. Navigate to `http://localhost:5173`
2. Log in with `admin@example.com / Admin1234!`
3. Click **Manage** in the left sidebar
4. Expected: Apps & Categories management page (not the placeholder)
5. Create an app → verify it appears immediately (optimistic update)
6. Select the app → create a category in the right panel
7. Expand the category → verify empty state message
8. Delete the category → verify count in confirmation dialog = 0

---

## Scenario Coverage

| Scenario | What to verify |
|---|---|
| S1 — Create app | App card appears immediately, no reload |
| S2 — Edit app | Modal pre-fills; name change reflected instantly |
| S3 — Delete app (with categories) | Confirmation shows "will delete N categories and M images" |
| S4 — Delete app (empty) | Confirmation shows simpler message |
| S5 — Create category | Appears in right panel in correct displayOrder position |
| S6 — Duplicate category name in same app | Inline error, modal stays open |
| S7 — Delete category | Confirmation shows image count; category disappears immediately |
| S8 — Expand category with images | Grid loads with thumbnails + photographer attribution |
| S9 — Toggle Top Rated | Badge updates immediately; rolls back on error |
| S10 — Move image to other category | Image disappears from source, appears in target |
| S11 — Delete image | Confirmation dialog; image removed immediately |
| S12 — RTL | Switch to Arabic → all labels, buttons, and layout direction correct |
| S13 — Skeleton loading | Navigate to Manage → skeletons visible before data loads |
| S14 — Network error rollback | Disable network mid-mutation → optimistic update reverts |
