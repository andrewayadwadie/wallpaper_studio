# Research: Dashboard Foundation

**Branch**: `001-dashboard-foundation` | **Date**: 2026-03-05

## Decision Log

---

### 1. Backend Framework: Fastify vs NestJS

**Decision**: Fastify 4

**Rationale**: Constitution states "Fastify preferred for performance." Fastify is 3x faster than Express, has schema-based validation built-in (JSON Schema / Zod via plugins), first-class TypeScript support, and a smaller bundle footprint. NestJS adds Angular-style DI and decorators which add complexity not needed for this project size (≤50 admin users, ~10 endpoints at foundation stage).

**Alternatives considered**:
- NestJS — more opinionated structure, better for very large teams but adds 40+ MB of decorators/DI overhead not justified here.
- Express — slower, no built-in schema validation, more manual wiring.

---

### 2. JWT Implementation: @fastify/jwt vs jsonwebtoken

**Decision**: `@fastify/jwt` (Fastify native plugin)

**Rationale**: `@fastify/jwt` integrates directly with Fastify's request lifecycle (`request.jwtVerify()`, `reply.jwtSign()`), eliminates manual middleware wiring, and supports async/await natively. It wraps `jsonwebtoken` internally so security properties are identical.

**Refresh Token Storage**: Refresh token hash stored in PostgreSQL `RefreshToken` table (not in Redis) so it persists across Redis restarts and enables explicit revocation. Redis stores the lockout state and failed-attempt counters (ephemeral, intentionally lost on restart).

**Token Rotation**: On every `/auth/refresh` call, the old refresh token record is marked `revokedAt = now()` and a new one is issued. Reuse of a revoked token triggers immediate family revocation (all tokens for that user invalidated) — a standard rotation security pattern.

**Alternatives considered**:
- `jsonwebtoken` directly — more boilerplate, no Fastify lifecycle integration.
- Storing refresh tokens in Redis — faster lookup but loses persistence across Redis restart; revocation gaps possible.

---

### 3. Redis Client: ioredis vs node-redis

**Decision**: `ioredis`

**Rationale**: ioredis has first-class TypeScript types, automatic reconnection, cluster support (future-proofing), and is the most widely adopted Redis client for Node.js. Used by BullMQ (which will be needed in later specs for job queues). Using one client library across the project avoids dual-client complexity.

**Alternatives considered**:
- `node-redis` (v4) — official client, good TypeScript support, but ioredis is more battle-tested in production at scale and has better BullMQ compatibility.

---

### 4. Rate Limiting: @fastify/rate-limit + Redis backend

**Decision**: `@fastify/rate-limit` with ioredis store

**Rationale**: Native Fastify plugin, zero-config integration. Redis backend ensures rate limit counters persist across server restarts and are shared across multiple server instances (horizontal scaling ready). The `max: 100` / `timeWindow: '1 minute'` configuration matches FR-015.

**Login-specific lockout**: Implemented separately in `auth.service.ts` using Redis keys with TTL (`lockout:${userId}` and `failedAttempts:${userId}`). This is distinct from IP-based rate limiting and targets account-level brute force.

---

### 5. TanStack Router: File-based vs Code-based routing

**Decision**: Code-based routing (route tree defined in `src/router/index.tsx`)

**Rationale**: File-based routing requires a Vite plugin (`@tanstack/router-plugin`) and generates route files automatically — good for large apps but adds tooling complexity at the foundation stage. Code-based routing in a single `router/index.tsx` file is explicit, easy to audit, and sufficient for the 6-route structure of this app. Can migrate to file-based later without breaking changes.

**Route tree**:
```
/ (redirect → /dashboard)
/login              ← public, redirects to /dashboard if already auth
/dashboard          ← protected, DashboardLayout wrapper
  /dashboard/       ← DashboardHomePage (welcome + 5 shortcut cards)
  /dashboard/ai     ← PlaceholderPage
  /dashboard/unsplash ← PlaceholderPage
  /dashboard/upload   ← PlaceholderPage
  /dashboard/manage   ← PlaceholderPage
  /dashboard/notifications ← PlaceholderPage
```

---

### 6. Zustand Store Structure

**Decision**: Single `authStore` slice with separate stores per feature (future)

**Rationale**: Zustand recommends one store per concern. The foundation needs only `authStore`. Future features add their own stores (e.g., `uiStore` for sidebar open/close, `uploadStore` for upload progress). Keeping stores separate prevents cross-feature state coupling.

**authStore shape**:
```ts
{
  user: { id, email, role } | null
  accessToken: string | null
  isAuthenticated: boolean
  login: (email, password) => Promise<void>
  logout: () => Promise<void>
  setAccessToken: (token: string) => void
  clearAuth: () => void
}
```

---

### 7. Axios Interceptors: Silent Token Refresh Pattern

**Decision**: Response interceptor with in-flight request queue

**Rationale**: When a 401 is received, the interceptor: (1) pauses all outgoing requests, (2) calls `/auth/refresh` once, (3) retries all queued requests with the new token if refresh succeeds, (4) redirects to `/login` if refresh fails. This prevents multiple simultaneous refresh calls (race condition) and is transparent to consumers.

**Alternatives considered**:
- Refresh on every request proactively — unnecessary overhead; access token is 15min so most requests will not hit 401.
- Letting each component handle 401 individually — duplicates logic, harder to maintain.

---

### 8. Postman Collection Format

**Decision**: Postman Collection v2.1 JSON

**Rationale**: v2.1 is the current stable format supported by all Postman/Newman versions. The collection is initialized at `/backend/postman/wallpaper-studio.json` with a `info` block, `variable` array for `{{baseUrl}}` and `{{accessToken}}`, and one folder per API module. Each endpoint gets a pre-request script to auto-set the Bearer token from the collection variable.

---

### 9. Environment Validation

**Decision**: Zod schema validation in `src/shared/config/env.ts`, loaded at startup

**Rationale**: Failing fast on missing env vars (e.g., missing `DATABASE_URL`) prevents cryptic runtime errors. The Zod schema parses `process.env` at import time and throws a descriptive error listing all missing fields if validation fails. The validated config object is the only place `process.env` is accessed — all other code imports from `config/env.ts`.

**Required env vars (backend)**:
```
NODE_ENV, PORT, DATABASE_URL, REDIS_URL,
JWT_ACCESS_SECRET, JWT_REFRESH_SECRET,
CORS_ALLOWED_ORIGINS, BCRYPT_ROUNDS
```

**Required env vars (frontend)**:
```
VITE_API_URL
```

---

### 10. Design System: Color Tokens from Reference Image

**Decision**: Custom Tailwind CSS theme extending default palette

**Reference image analysis**:
- Background: `#0d0621` (deep dark purple)
- Sidebar: `#160d38` (slightly lighter purple)
- Card surfaces: `#1a1040` (dark navy-purple)
- Primary accent: `#00e5ff` / `#00bcd4` (cyan/turquoise)
- Secondary accent: `#7c3aed` → `#a855f7` (violet-purple gradient)
- Text primary: `#ffffff`
- Text muted: `#94a3b8`
- Active nav item: full-width cyan bar (`#00e5ff` background, dark text)
- Chart gradients: `from-violet-600 to-cyan-400`

These are added to `tailwind.config.ts` as `theme.extend.colors.brand.*` tokens.
