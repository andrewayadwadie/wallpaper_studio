# Implementation Plan: Dashboard Foundation

**Branch**: `001-dashboard-foundation` | **Date**: 2026-03-05 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-dashboard-foundation/spec.md`

## Summary

Build the full-stack foundation for the Wallpaper Studio content management dashboard. The backend is a Fastify + TypeScript server with PostgreSQL (Prisma ORM), Redis, JWT authentication (access + refresh tokens), account lockout, structured Pino logging, and a centralized error handler. The frontend is a React 18 + TypeScript + Vite SPA with Shadcn/ui, TanStack Router, TanStack Query, Zustand auth store, Axios with interceptors, react-i18next (Arabic RTL + English LTR), skeleton loading components, a login page, and a dashboard shell with 6-item sidebar navigation and a static welcome home page.

## Technical Context

**Language/Version**: TypeScript 5.4+ — backend (Node.js 20 LTS) and frontend (browser)
**Primary Dependencies (Backend)**: Fastify 4, @fastify/jwt, @fastify/cookie, @fastify/cors, @fastify/helmet, @fastify/rate-limit, Prisma 5, Zod, ioredis, Pino, bcrypt
**Primary Dependencies (Frontend)**: React 18, Vite 5, Tailwind CSS 3, Shadcn/ui, TanStack Router v1, TanStack Query v5, Zustand 4, React Hook Form, Zod, react-i18next, Axios
**Storage**: PostgreSQL 15+ (primary data), Redis 7+ (session cache, rate-limit counters, lockout state)
**Testing**: Jest + Supertest (backend integration tests), Vitest + React Testing Library (frontend)
**Target Platform**: Web — modern browsers (Chrome, Firefox, Edge, Safari latest 2). Server: Linux/Windows Node.js 20
**Project Type**: Web application — monorepo with `/backend` and `/frontend` at repository root
**Performance Goals**: Login response < 3s end-to-end; health endpoint < 500ms; language switch < 1s; skeleton loaders visible < 200ms
**Constraints**: Access token TTL = 15 min (in-memory only); Refresh token TTL = 7 days (httpOnly Secure SameSite=Strict cookie); rate limit = 100 req/min/IP; login lockout = 15 min after 5 consecutive failures; no `any` types; no raw SQL
**Scale/Scope**: ≤50 admin users, 6 navigation routes, 3 auth endpoints + 1 health endpoint, 2 locale namespaces

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Result |
|---|---|---|
| I. Clean Layered Architecture | Routes → Controllers → Services → Repositories → DB; modules self-contained under `src/modules/<name>/`; frontend features under `src/features/<name>/` | PASS |
| II. Type-Safety | TypeScript everywhere; Zod schemas as source of truth; Prisma types authoritative; no `any` | PASS |
| III. Security by Default | Helmet on all responses; Redis-backed rate limiting; bcrypt cost ≥12; httpOnly Secure cookie for refresh token; token rotation on every refresh; CORS allowlist; account lockout after 5 failed logins | PASS |
| IV. Observability & Error Handling | Centralized Fastify errorHandler; typed AppError class; Pino structured logging with timestamp + requestId + userId + module; log all auth events + 4xx/5xx + requests >2s; React ErrorBoundary at app root | PASS |
| V. Localization-First | react-i18next; locale files at `src/shared/i18n/locales/{en,ar}/common.json`; RTL applied via `document.documentElement.dir`; language persisted to localStorage; Intl API for formatting | PASS |

**No violations. No Complexity Tracking entries required.**

*Post-Phase 1 re-check: All principles maintained — see data-model.md and contracts/ for verification.*

## Project Structure

### Documentation (this feature)

```text
specs/001-dashboard-foundation/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   ├── auth-api.md      # Auth endpoints contract
│   └── health-api.md    # Health endpoint contract
└── tasks.md             # Phase 2 output (/speckit.tasks — not created here)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── modules/
│   │   └── auth/
│   │       ├── auth.routes.ts        ← Fastify route registration
│   │       ├── auth.controller.ts    ← Request/response mapping only
│   │       ├── auth.service.ts       ← Business logic (login, refresh, logout, lockout)
│   │       ├── auth.repository.ts    ← Prisma DB queries for User + RefreshToken
│   │       ├── auth.schema.ts        ← Zod schemas (LoginRequest, TokenResponse)
│   │       └── auth.types.ts         ← TypeScript types inferred from schemas
│   ├── shared/
│   │   ├── middleware/
│   │   │   ├── errorHandler.ts       ← Global Fastify error hook
│   │   │   ├── verifyToken.ts        ← JWT verification hook (onRequest)
│   │   │   └── requestLogger.ts      ← Pino request timing hook
│   │   ├── errors/
│   │   │   └── AppError.ts           ← Typed error class (statusCode, code, isOperational)
│   │   ├── lib/
│   │   │   ├── redis.ts              ← ioredis singleton
│   │   │   └── prisma.ts             ← Prisma client singleton
│   │   ├── utils/
│   │   │   └── logger.ts             ← Pino instance with base fields
│   │   └── config/
│   │       └── env.ts                ← Zod-validated environment config
│   └── app.ts                        ← Fastify server bootstrap + plugin registration
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.sql                      ← Dev/test admin insert (hashed password)
├── scripts/
│   └── create-admin.ts               ← CLI: npm run create-admin
├── postman/
│   └── wallpaper-studio.json         ← Postman collection v2.1
├── .env.example
├── tsconfig.json
└── package.json

frontend/
├── src/
│   ├── features/
│   │   └── dashboard/
│   │       └── components/
│   │           ├── WelcomeHome.tsx   ← Static home page (5 shortcut cards)
│   │           └── WelcomeHome.test.tsx
│   ├── shared/
│   │   ├── components/
│   │   │   ├── ui/                  ← Shadcn/ui generated components
│   │   │   ├── Skeleton.tsx         ← Reusable skeleton loader (card, text, table variants)
│   │   │   ├── ErrorBoundary.tsx    ← React error boundary wrapping app root
│   │   │   └── ProtectedRoute.tsx   ← Auth guard redirecting to /login
│   │   ├── hooks/
│   │   │   └── useAuth.ts           ← Auth actions (login, logout, refresh)
│   │   ├── lib/
│   │   │   ├── axios.ts             ← Axios instance + request/response interceptors
│   │   │   └── queryClient.ts       ← TanStack Query client with global error handler
│   │   ├── store/
│   │   │   └── authStore.ts         ← Zustand: user, accessToken, isAuthenticated
│   │   └── i18n/
│   │       ├── index.ts             ← i18next initialization
│   │       └── locales/
│   │           ├── en/
│   │           │   └── common.json
│   │           └── ar/
│   │               └── common.json
│   ├── layouts/
│   │   └── DashboardLayout.tsx      ← Sidebar + TopBar + <Outlet /> wrapper
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── DashboardHomePage.tsx    ← Renders WelcomeHome
│   │   └── PlaceholderPage.tsx      ← Generic placeholder for future feature pages
│   ├── router/
│   │   └── index.tsx                ← TanStack Router tree definition
│   └── main.tsx                     ← React root, providers, ErrorBoundary
├── tailwind.config.ts
├── components.json                  ← Shadcn/ui config
├── vite.config.ts
├── .env.example
└── package.json
```

**Structure Decision**: Option 2 (Web Application) — separate `/backend` and `/frontend` directories at repository root. This matches the monorepo requirement, the constitution's module layout rules, and the future need to deploy backend and frontend independently.
