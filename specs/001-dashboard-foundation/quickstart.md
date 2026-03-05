# Quickstart: Dashboard Foundation

**Branch**: `001-dashboard-foundation`

Step-by-step guide to get the full stack running locally from scratch.

---

## Prerequisites

| Tool | Minimum Version | Check |
|---|---|---|
| Node.js | 20 LTS | `node --version` |
| npm | 10+ | `npm --version` |
| PostgreSQL | 15+ | `psql --version` |
| Redis | 7+ | `redis-cli --version` |
| Git | any | `git --version` |

---

## 1. Clone and Install

```bash
# From repository root
npm install --prefix backend
npm install --prefix frontend
```

---

## 2. Backend Environment Setup

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
NODE_ENV=development
PORT=3001

# PostgreSQL connection string
DATABASE_URL="postgresql://postgres:password@localhost:5432/wallpaper_studio"

# Redis connection string
REDIS_URL="redis://localhost:6379"

# JWT secrets — use 32+ character random strings
JWT_ACCESS_SECRET="change-me-to-a-random-32-char-string-xxx"
JWT_REFRESH_SECRET="change-me-to-a-different-32-char-string"

# CORS — comma-separated list of allowed origins
CORS_ALLOWED_ORIGINS="http://localhost:5173"

# bcrypt cost factor (12 for production, 10 for dev to speed up tests)
BCRYPT_ROUNDS=10
```

---

## 3. Database Setup

```bash
# Create the database (if it doesn't exist)
createdb wallpaper_studio

# Run Prisma migrations
cd backend
npx prisma migrate dev --name init
```

---

## 4. Create First Admin User

**Option A — Interactive CLI (recommended)**:
```bash
cd backend
npm run create-admin
# Prompts: Enter email: admin@example.com
# Prompts: Enter password: (min 8 chars)
# Output: Admin user created successfully
```

**Option B — SQL seed file (dev/test)**:
```bash
cd backend
psql $DATABASE_URL < prisma/seed.sql
# Default credentials in seed.sql: admin@example.com / Admin1234!
# Change immediately after first login in production
```

---

## 5. Start Backend

```bash
cd backend
npm run dev
# Server starts on http://localhost:3001
```

**Verify**:
```bash
curl http://localhost:3001/api/v1/health
# Expected: { "success": true, "data": { "status": "ok", ... } }
```

---

## 6. Frontend Environment Setup

```bash
cp frontend/.env.example frontend/.env
```

Edit `frontend/.env`:

```env
VITE_API_URL=http://localhost:3001
```

---

## 7. Start Frontend

```bash
cd frontend
npm run dev
# App starts on http://localhost:5173
```

---

## 8. Verify Full Stack

1. Open `http://localhost:5173` in browser.
2. You should be redirected to `/login`.
3. Enter credentials from step 4.
4. On success, you should see the dashboard shell with the sidebar and welcome home page.
5. Click the language toggle (AR/EN) — interface should switch to Arabic RTL.
6. Click each sidebar item — placeholder pages should render.
7. Click Logout — you should be returned to `/login`.

---

## 9. Validate Acceptance Criteria

| Test | Command / Action | Expected |
|---|---|---|
| Health endpoint | `curl localhost:3001/api/v1/health` | 200, `status: "ok"` |
| Login success | POST `/api/v1/auth/login` valid creds | 200, accessToken returned |
| Login failure | POST `/api/v1/auth/login` wrong pass | 401 |
| Lockout | 5x wrong password attempts | 6th attempt returns 423 |
| Rate limit | 101 requests in 60s from same IP | 429 response |
| Token refresh | DELETE accessToken from memory, trigger request | 200 with new token, no re-login |
| RTL layout | Click language toggle to Arabic | `dir="rtl"` on `<html>`, text in Arabic |
| Language persist | Switch to Arabic, refresh page | Arabic still active |
| Protected route | Navigate to `/dashboard` without login | Redirect to `/login` |
| Skeleton loader | Navigate to any page on slow network | Skeleton visible before content |

---

## Common Issues

**`DATABASE_URL` connection refused**:
- Ensure PostgreSQL is running: `pg_ctl status` or `brew services list`
- Check host/port/credentials in `.env`

**`REDIS_URL` connection refused**:
- Start Redis: `redis-server` or `brew services start redis`

**Port 3001 already in use**:
- Change `PORT=3002` in `backend/.env`

**Prisma migration error "relation already exists"**:
- Run `npx prisma migrate reset` (drops and recreates the dev database)

**Frontend shows blank page**:
- Check browser console for CORS errors — ensure `CORS_ALLOWED_ORIGINS` in backend `.env` matches frontend origin exactly
