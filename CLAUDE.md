# Wallpaper Studio — Development Guidelines

**Project**: Full-stack content management dashboard for wallpaper images, categories, and apps.
**Architecture**: Monorepo — `/backend` (Fastify + TypeScript) and `/frontend` (React 18 + Vite)

---

## Tech Stack

### Backend (`/backend`)
- **Runtime**: Node.js 20 LTS
- **Framework**: Fastify 4 + TypeScript 5.4+
- **ORM**: Prisma 5 (PostgreSQL 15+)
- **Cache/Sessions**: Redis 7+ (ioredis)
- **Auth**: JWT via @fastify/jwt (access 15min) + refresh token (7d, httpOnly cookie, SHA-256 hash in DB)
- **Validation**: Zod schemas (source of truth for all I/O)
- **Logging**: Pino structured logger
- **Security**: Helmet, @fastify/rate-limit (100/min/IP), bcrypt (rounds ≥10 dev, ≥12 prod)

### Frontend (`/frontend`)
- **Framework**: React 18 + Vite 5 + TypeScript 5.4+
- **Styling**: Tailwind CSS 3 + Shadcn/ui
- **Routing**: TanStack Router v1 (code-based, `/frontend/src/router/index.tsx`)
- **State**: Zustand (`authStore` at `/frontend/src/shared/store/authStore.ts`)
- **HTTP**: Axios with silent token-refresh interceptors (`/frontend/src/shared/lib/axios.ts`)
- **i18n**: react-i18next — English (LTR) + Arabic (RTL), persisted to localStorage

---

## Key File Paths

| Purpose | Path |
|---|---|
| Backend entry | `backend/src/server.ts` |
| Fastify app bootstrap | `backend/src/app.ts` |
| Auth module | `backend/src/modules/auth/` |
| Health module | `backend/src/modules/health/` |
| Media manager module | `backend/src/modules/media/` |
| Background queues + workers | `backend/src/queues/` |
| Media manager feature (FE) | `frontend/src/features/media/` |
| Shared middleware | `backend/src/shared/middleware/` |
| Prisma schema | `backend/prisma/schema.prisma` |
| Env config (Zod) | `backend/src/shared/config/env.ts` |
| Postman collection | `backend/postman/wallpaper-studio.json` |
| Frontend entry | `frontend/src/main.tsx` |
| Router tree | `frontend/src/router/index.tsx` |
| Auth store | `frontend/src/shared/store/authStore.ts` |
| Axios + interceptors | `frontend/src/shared/lib/axios.ts` |
| i18n init | `frontend/src/shared/i18n/index.ts` |
| Locale files | `frontend/src/shared/i18n/locales/{en,ar}/common.json` |
| Dashboard layout | `frontend/src/layouts/DashboardLayout.tsx` |
| Brand theme tokens | `frontend/tailwind.config.ts` |

---

## Commands

### Backend
```bash
cd backend
cp .env.example .env           # First-time setup
npm install
npx prisma migrate dev         # Apply DB migrations
npm run create-admin           # Create admin user interactively
psql $DATABASE_URL < prisma/seed.sql  # Or seed with default admin
npm run dev                    # Start dev server on :3001
```

### Frontend
```bash
cd frontend
cp .env.example .env           # First-time setup
npm install
npm run dev                    # Start dev server on :5173
```

### Docker (containerized full stack)
```bash
docker compose up --build      # App + Postgres + Redis + seeded admin, one command
```
Single image serves the built dashboard SPA and API from one port (see `Dockerfile`, `docker-compose.yml`). Full deployment runbook for Bunny Magic Containers: `docs/deploy-bunny.md`. Design docs: `specs/019-docker-containerization/`.

---

## Architecture Rules (from constitution)

1. **Clean Layered Architecture**: Routes → Controllers → Services → Repositories → DB. No cross-layer shortcuts.
2. **Type-Safety**: No `any` types. All I/O validated with Zod at boundaries.
3. **Security by Default**: Helmet on every response, rate limiting enforced, bcrypt cost ≥12 in prod, httpOnly Secure cookies, token rotation on every refresh.
4. **Observability**: All auth events logged (success/fail/lockout), all 4xx/5xx logged, slow requests (>2s) logged. AppError class for typed errors.
5. **Localization-First**: All UI strings via react-i18next keys. RTL set on `document.documentElement.dir`. No hardcoded text in components.

---

## Media Manager (SPEC 020)

- A category's media is the **union of two tables**: `uploaded_images` (admin uploads) and `image_assignments` (Unsplash). Identity is always the pair `(source, id)` — a bare id cannot say which table it came from, and only uploads own a stored file.
- **Do not reuse `categoriesService.getCategoryImages`** for paginated listing: it loads every row of both tables into memory and then slices. The media module uses keyset pagination on `(ts DESC, source ASC, id ASC)` instead.
- Bulk delete writes `pending_file_deletions` outbox rows **inside the same transaction** as the record delete; a BullMQ worker (`backend/src/queues/`) reclaims R2 objects with bounded retries. Enqueueing after the commit would reopen the crash window the outbox exists to close.
- Category types are `IMAGES` / `VIDEOS` / `IMAGE_CLASSIFICATION`. A classification category can also hold media with no sub-category — surfaced as the virtual `unassigned` level.
- Selection can be a listed set (max 500/request) **or** whole-level (`mode: 'level'`) with capped exclusions, so selecting 10,000 items is still one request.

## API Envelope (mandatory for all responses)

```json
{ "success": boolean, "data": object | null, "message": string }
```

---

## Brand Design Tokens

| Token | Value | Usage |
|---|---|---|
| `brand-bg` | `#0d0621` | Page background |
| `brand-sidebar` | `#160d38` | Sidebar / inputs |
| `brand-card` | `#1a1040` | Card surfaces |
| `brand-cyan` | `#00e5ff` | Primary accent / active nav |
| `brand-purple` | `#7c3aed` | Secondary accent / gradient start |
| `brand-muted` | `#94a3b8` | Secondary text |

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
