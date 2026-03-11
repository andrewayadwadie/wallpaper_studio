# Tasks: Dashboard Foundation

**Input**: Design documents from `/specs/001-dashboard-foundation/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/auth-api.md, contracts/health-api.md, quickstart.md

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. No test tasks generated (not requested in spec).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Exact file paths included in all descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize both monorepo packages with all dependencies, TypeScript config, and environment templates. These tasks create the skeleton every subsequent task writes into.

- [x] T001 Create backend Node.js project with all dependencies in backend/package.json (fastify, @fastify/jwt, @fastify/cookie, @fastify/cors, @fastify/helmet, @fastify/rate-limit, prisma, @prisma/client, zod, ioredis, pino, bcrypt, dotenv, tsx, typescript, @types/node, @types/bcrypt)
- [x] T002 [P] Create frontend Vite+React project with all dependencies in frontend/package.json (react, react-dom, @vitejs/plugin-react, vite, typescript, tailwindcss, @tanstack/react-router, @tanstack/react-query, zustand, react-hook-form, @hookform/resolvers, zod, react-i18next, i18next, i18next-browser-languagedetector, axios, @radix-ui/react-slot, clsx, tailwind-merge)
- [x] T003 [P] Configure backend TypeScript compiler with strict mode, module resolution, and path aliases in backend/tsconfig.json
- [x] T004 [P] Configure frontend TypeScript and Vite with React plugin and path alias @ → src/ in frontend/tsconfig.json and frontend/vite.config.ts
- [x] T005 [P] Create backend environment template with all required variables (NODE_ENV, PORT, DATABASE_URL, REDIS_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, CORS_ALLOWED_ORIGINS, BCRYPT_ROUNDS) in backend/.env.example
- [x] T006 [P] Create frontend environment template with VITE_API_URL variable in frontend/.env.example

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core shared infrastructure that MUST be complete before any user story can be implemented. Backend: Prisma schema, singletons, AppError, error handler, middleware, Fastify bootstrap. Frontend: Query client, app root.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T007 Define Prisma schema with User model (id UUID, email unique, passwordHash, role ADMIN, failedLoginAttempts, lockedUntil, createdAt, updatedAt) and RefreshToken model (id UUID, userId FK, tokenHash unique, expiresAt, revokedAt, createdAt) with indexes in backend/prisma/schema.prisma
- [x] T008 [P] Create Zod-validated environment config that parses process.env at import time and throws descriptive error on missing fields in backend/src/shared/config/env.ts
- [x] T009 [P] Create Pino logger singleton with base fields (timestamp, module, requestId) and log-level from env in backend/src/shared/utils/logger.ts
- [x] T010 [P] Create Prisma client singleton (single instance exported, graceful shutdown hook) in backend/src/shared/lib/prisma.ts
- [x] T011 [P] Create ioredis client singleton with auto-reconnect config and connection error logging in backend/src/shared/lib/redis.ts
- [x] T012 Create typed AppError class extending Error with statusCode, code, message, and isOperational flag in backend/src/shared/errors/AppError.ts
- [x] T013 Create global Fastify setErrorHandler hook that maps AppError to standard envelope { success, data, message } and logs non-operational errors in backend/src/shared/middleware/errorHandler.ts
- [x] T014 Create verifyToken onRequest hook that validates Authorization: Bearer JWT, attaches decoded payload to request.user, and throws 401 AppError on invalid/missing token in backend/src/shared/middleware/verifyToken.ts
- [x] T015 Create requestLogger onResponse hook that logs all 4xx/5xx responses and any request exceeding 2 seconds with timestamp, level, method, path, statusCode, responseTime, and requestId in backend/src/shared/middleware/requestLogger.ts
- [x] T016 Bootstrap Fastify app: register @fastify/helmet (all defaults), @fastify/cors (CORS_ALLOWED_ORIGINS allowlist), @fastify/rate-limit (Redis store, max 100, timeWindow 1 minute), @fastify/cookie, @fastify/jwt (JWT_ACCESS_SECRET), and attach errorHandler + requestLogger hooks in backend/src/app.ts
- [x] T017 Create backend server entry point that imports env config, creates Fastify instance, calls app.ts bootstrap, and listens on PORT in backend/src/server.ts
- [x] T018 [P] Create TanStack Query client with global onError handler (logs errors, redirects to /login on 401) in frontend/src/shared/lib/queryClient.ts
- [x] T019 Create React app root that mounts RouterProvider, QueryClientProvider, and ErrorBoundary and imports i18n initialization in frontend/src/main.tsx

**Checkpoint**: `cd backend && npm run dev` starts server on port 3001 without errors. All env vars validated. Redis and Prisma connections established.

---

## Phase 3: User Story 4 - Backend Health & API Foundation (Priority: P1)

**Goal**: Running backend server with health endpoint, security headers, rate limiting, structured logging, and initialized Postman collection.

**Independent Test**: Start backend, `curl localhost:3001/api/v1/health` returns 200 with `{ success: true, data: { status: "ok", services: { database: "ok", redis: "ok" } }, message: "Service is healthy" }`. Sending 101 requests in 60s from same IP returns 429. Every response includes security headers.

- [x] T020 [US4] Implement health controller that runs Prisma `$queryRaw` SELECT 1 and Redis PING, returns 200 with { status: "ok" } when both pass or 503 with { status: "degraded" } when either fails, including timestamp and uptime in backend/src/modules/health/health.controller.ts
- [x] T021 [US4] Create health routes Fastify plugin (GET /health, no verifyToken, exempt from rate-limit via config: { rateLimit: false }) in backend/src/modules/health/health.routes.ts
- [x] T022 [US4] Register health routes plugin in backend/src/app.ts with prefix /api/v1
- [x] T023 [P] [US4] Create Postman collection v2.1 JSON with info block, {{baseUrl}} and {{accessToken}} collection variables, and health endpoint (GET {{baseUrl}}/api/v1/health) documented with expected 200 and 503 responses in backend/postman/wallpaper-studio.json

**Checkpoint**: Health endpoint returns correct envelope. Security headers visible in response (X-Frame-Options, X-Content-Type-Options, etc.). 429 returned after rate limit exceeded.

---

## Phase 4: User Story 1 - Admin Logs In (Priority: P1) 🎯 MVP

**Goal**: Full login/refresh/logout flow working end-to-end. Admin can log in, session persists across page refreshes via silent token refresh, and logout terminates session.

**Independent Test**: Open http://localhost:5173 → redirected to /login. Enter valid credentials → redirected to /dashboard within 3s. Refresh page → session persists (no re-login). Enter wrong password 5 times → 6th attempt returns lockout message with remaining time. Click logout → redirected to /login with session cleared.

### Backend Auth

- [x] T024 [P] [US1] Define Zod schemas (LoginRequestSchema with email.toLowerCase() + password min8 max128, TokenResponseSchema) and infer TypeScript types in backend/src/modules/auth/auth.schema.ts and backend/src/modules/auth/auth.types.ts
- [x] T025 [P] [US1] Implement auth repository with methods: findUserByEmail, createRefreshToken, findRefreshTokenByHash, revokeTokenById, revokeAllUserTokens (family invalidation), updateFailedAttempts, resetLoginAttempts in backend/src/modules/auth/auth.repository.ts
- [x] T026 [US1] Implement auth service: login (check lockout via Redis, verify bcrypt, reset or increment failedAttempts, issue access JWT + store refresh token hash SHA-256 in DB, set lockout:{userId} Redis key after 5th failure), refresh (lookup tokenHash, detect reuse → family revocation, rotate token), logout (revoke token, clear cookie) in backend/src/modules/auth/auth.service.ts
- [x] T027 [US1] Implement auth controller: map request/response for /login (return accessToken + user in body, set httpOnly Secure SameSite=Strict Path=/api/v1/auth Max-Age=604800 refreshToken cookie), /refresh (rotate cookie + return new accessToken), /logout (clear cookie) in backend/src/modules/auth/auth.controller.ts
- [x] T028 [US1] Create auth routes Fastify plugin with POST /login, POST /refresh (both public), POST /logout (preHandler: verifyToken) in backend/src/modules/auth/auth.routes.ts
- [x] T029 [US1] Register auth routes plugin in backend/src/app.ts with prefix /api/v1/auth
- [x] T030 [US1] Add auth folder with login, refresh, logout requests to Postman collection in backend/postman/wallpaper-studio.json (pre-request script sets Bearer from {{accessToken}} variable)

### Frontend Auth

- [x] T031 [P] [US1] Create Zustand authStore with state { user: { id, email, role } | null, accessToken: string | null, isAuthenticated: boolean } and actions { login, logout, setAccessToken, clearAuth } in frontend/src/shared/store/authStore.ts
- [x] T032 [P] [US1] Create Axios instance with base URL from VITE_API_URL, request interceptor (attaches Authorization: Bearer from authStore), and response interceptor (on 401: pause queue, call /auth/refresh once, drain queue with new token, redirect to /login on refresh failure) in frontend/src/shared/lib/axios.ts
- [x] T033 [US1] Create useAuth hook with login(email, password) calling POST /api/v1/auth/login + updating authStore, and logout() calling POST /api/v1/auth/logout + clearing store in frontend/src/shared/hooks/useAuth.ts
- [x] T034 [US1] Create LoginPage with React Hook Form + Zod validation (email format, password min 8), submit calls useAuth.login(), displays server error messages including lockout remaining time, redirects to /dashboard on success in frontend/src/pages/LoginPage.tsx
- [x] T035 [US1] Create ProtectedRoute component that reads isAuthenticated from authStore, redirects to /login preserving the target URL in the state, and renders children when authenticated in frontend/src/shared/components/ProtectedRoute.tsx
- [x] T036 [US1] Set up TanStack Router with root redirect (/ → /dashboard), /login route (public, redirects to /dashboard if already authenticated), and /dashboard route (wrapped in ProtectedRoute) in frontend/src/router/index.tsx

**Checkpoint**: Full auth flow working. Login, session persistence via silent refresh, lockout message on 5th failure, logout all working correctly.

---

## Phase 5: User Story 2 - Admin Views Dashboard Shell (Priority: P1)

**Goal**: Dashboard shell layout with sidebar navigation, top bar, static welcome home page with 5 shortcut cards, placeholder pages for all feature routes, and responsive mobile overlay drawer.

**Independent Test**: After login, sidebar shows 6 nav items with Dashboard active-highlighted. Top bar shows app title + language toggle + logout. Clicking sidebar items routes to placeholder pages. Home page shows 5 shortcut cards with no API calls. Resizing below 768px hides sidebar and shows hamburger. Tapping hamburger opens overlay drawer with dim backdrop.

- [x] T037 [P] [US2] Configure Tailwind CSS with custom brand theme tokens: brand.bg (#0d0621), brand.sidebar (#160d38), brand.card (#1a1040), brand.cyan (#00e5ff), brand.purple (#7c3aed), brand.muted (#94a3b8) in frontend/tailwind.config.ts
- [x] T038 [P] [US2] Initialize Shadcn/ui: create components.json with dark theme config, install button and card base components in frontend/components.json and frontend/src/shared/components/ui/
- [x] T039 [P] [US2] Create Sidebar component with 6 navigation links (Dashboard → /dashboard, AI Generation → /dashboard/ai, Unsplash → /dashboard/unsplash, Upload → /dashboard/upload, Manage Apps → /dashboard/manage, Notifications → /dashboard/notifications), active state cyan highlight bar, icon per item, dark-purple themed in frontend/src/layouts/Sidebar.tsx
- [x] T040 [P] [US2] Create TopBar component with application title on the left, and language toggle (AR/EN button) + logout button on the right, using brand theme colors in frontend/src/layouts/TopBar.tsx
- [x] T041 [US2] Create DashboardLayout combining fixed Sidebar (w-64 hidden md:flex), TopBar (h-16 fixed), and main content <Outlet /> with md:ml-64 offset; add mobile overlay drawer (sidebar slides in on hamburger click, full-height, dim backdrop closes it, 300ms smooth transition) in frontend/src/layouts/DashboardLayout.tsx
- [x] T042 [P] [US2] Create WelcomeHome component with app title, brief description, and 5 shortcut cards (one per feature: AI Generation, Unsplash, Upload, Manage Apps, Notifications — each with icon, title, description, and link to feature route), no API calls in frontend/src/features/dashboard/components/WelcomeHome.tsx
- [x] T043 [US2] Create DashboardHomePage that renders WelcomeHome in frontend/src/pages/DashboardHomePage.tsx
- [x] T044 [US2] Create PlaceholderPage that displays the current route's feature name and a "Coming Soon" message in frontend/src/pages/PlaceholderPage.tsx
- [x] T045 [US2] Extend TanStack Router: add /dashboard nested route tree with DashboardLayout as parent, index → DashboardHomePage, /ai → PlaceholderPage, /unsplash → PlaceholderPage, /upload → PlaceholderPage, /manage → PlaceholderPage, /notifications → PlaceholderPage in frontend/src/router/index.tsx

**Checkpoint**: Login → see dashboard shell with sidebar, top bar, 5 shortcut cards on home. Sidebar navigation works. Mobile overlay drawer opens/closes smoothly. Logout returns to /login.

---

## Phase 6: User Story 3 - Admin Switches Language (Priority: P2)

**Goal**: Full bilingual support (English/Arabic) with instant RTL/LTR layout switching on language toggle and preference persistence across browser sessions.

**Independent Test**: Toggle EN → AR: all text switches to Arabic, document.documentElement.dir becomes "rtl", sidebar/top bar re-flow right-to-left within 1 second. Toggle back → LTR restored. Close browser and reopen → Arabic still active.

- [x] T046 [P] [US3] Create i18next initialization with i18next-browser-languagedetector (localStorage key: i18nextLng), react-i18next, English as fallback, and onLanguageChanged callback that updates document.documentElement.dir ("rtl"/"ltr") and document.documentElement.lang ("ar"/"en") in frontend/src/shared/i18n/index.ts
- [x] T047 [P] [US3] Create English locale file with all UI string keys: nav items (dashboard, ai, unsplash, upload, manage, notifications), top bar (title, languageToggle, logout), login form (email, password, submit, errors), welcome page (title, description, card titles/descriptions), and placeholder page strings in frontend/src/shared/i18n/locales/en/common.json
- [x] T048 [P] [US3] Create Arabic locale file with all keys from en/common.json translated to Arabic in frontend/src/shared/i18n/locales/ar/common.json
- [x] T049 [US3] Wire language toggle button in TopBar to call i18n.changeLanguage('ar' | 'en') and debounce rapid clicks (300ms) in frontend/src/layouts/TopBar.tsx
- [x] T050 [US3] Replace all hardcoded UI strings in Sidebar.tsx, TopBar.tsx, LoginPage.tsx, WelcomeHome.tsx, and PlaceholderPage.tsx with useTranslation() t() calls using keys from common.json

**Checkpoint**: Click AR toggle → all UI text in Arabic, layout RTL, sidebar icons/text mirror. Refresh → Arabic persists. Click EN → English LTR restored instantly.

---

## Phase 7: User Story 5 - Loading States (Priority: P2)

**Goal**: Animated skeleton loaders visible within 200ms of page navigation, replacing blank screens during loading. React ErrorBoundary catches unexpected errors at the app root.

**Independent Test**: Navigate between pages on throttled (3G) network → skeleton loaders animate in place of content for the full loading duration, then smoothly transition to real content. Intentionally throw an error → ErrorBoundary catches and displays fallback UI instead of white screen.

- [x] T051 [P] [US5] Create Skeleton component with card variant (rounded rect, fixed height), text variant (varying-width lines), and avatar variant (circle), all using Tailwind animate-pulse with brand.card background in frontend/src/shared/components/Skeleton.tsx
- [x] T052 [P] [US5] Create ErrorBoundary React class component with componentDidCatch logging and a fallback UI showing error message + reload button in frontend/src/shared/components/ErrorBoundary.tsx
- [x] T053 [US5] Mount ErrorBoundary in frontend/src/main.tsx wrapping the RouterProvider so any unhandled component error is caught at app root
- [x] T054 [US5] Add Skeleton loading state to LoginPage while the auth API call is in-flight (disable form, show spinner or skeleton over submit button) in frontend/src/pages/LoginPage.tsx
- [x] T055 [US5] Add Skeleton loading states to DashboardHomePage and PlaceholderPage using card and text variants to approximate the loaded layout in frontend/src/pages/DashboardHomePage.tsx and frontend/src/pages/PlaceholderPage.tsx
- [x] T056 [US5] Configure TanStack Query client with suspense: false, retry: 1, staleTime: 30000, and global onError that logs errors in frontend/src/shared/lib/queryClient.ts

**Checkpoint**: Throttle network in DevTools → skeleton loaders appear on page navigation and animate. ErrorBoundary tested by temporarily throwing in a component → fallback UI displays.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Admin tooling, database seeding, documentation, and final validation across all user stories.

- [x] T057 [P] Create admin CLI script that prompts for email and password, validates input, bcrypt-hashes the password with BCRYPT_ROUNDS, and inserts User record via Prisma in backend/scripts/create-admin.ts; register as `create-admin` script in backend/package.json
- [x] T058 [P] Create SQL seed file with one example admin INSERT statement (pre-hashed password for Admin1234!, note to change in production) in backend/prisma/seed.sql
- [x] T059 [P] Create root CLAUDE.md with project overview, tech stack summary, key file paths, and commands (npm run dev, npm run create-admin, npx prisma migrate dev) at CLAUDE.md
- [x] T060 Run `npx prisma migrate dev --name init` in backend/ to apply schema to development database and confirm migration succeeds
- [x] T061 Validate all quickstart.md acceptance criteria: health endpoint (200), login success (200 + accessToken), login failure (401), lockout after 5 wrong attempts (423), rate limit (429 after 101 req/min), token refresh (new token without re-login), RTL layout (dir="rtl" on html element), language persist (refresh retains Arabic), protected route redirect (unauthenticated → /login), skeleton loader visible

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately; T002–T006 can all run in parallel with T001
- **Foundational (Phase 2)**: Requires Phase 1 complete — T008–T012 can run in parallel; T013–T016 require T012; T017 requires T016; T018–T019 can run in parallel once frontend package.json exists
- **Phase 3 [US4]**: Requires Phase 2 complete — T020–T023 can run (T023 in parallel)
- **Phase 4 [US1]**: Requires Phase 2 + Phase 3 complete — T024/T025/T031/T032 can run in parallel
- **Phase 5 [US2]**: Requires Phase 4 complete (needs router + ProtectedRoute) — T037/T038/T039/T040/T042 can run in parallel
- **Phase 6 [US3]**: Requires Phase 5 complete (needs all UI components to translate) — T046/T047/T048 in parallel
- **Phase 7 [US5]**: Requires Phase 5 complete (needs pages to add skeletons to) — T051/T052 in parallel
- **Phase 8**: Requires all user story phases complete

### User Story Dependencies

- **US4 (Phase 3)**: Depends only on Foundational — first user story to complete
- **US1 (Phase 4)**: Depends on US4 (server must be running with routes registered)
- **US2 (Phase 5)**: Depends on US1 (needs ProtectedRoute and router for shell)
- **US3 (Phase 6)**: Depends on US2 (all UI components must exist to add translations)
- **US5 (Phase 7)**: Depends on US2 (pages must exist to add skeleton states)

### Parallel Opportunities Per Phase

**Phase 1**: T002, T003, T004, T005, T006 all run in parallel after T001

**Phase 2**: T008, T009, T010, T011 run in parallel after T007; T013, T014, T015 run in parallel after T012; T018 runs in parallel with any backend task

**Phase 3**: T023 runs in parallel with T020; T022 requires T021

**Phase 4**: T024, T025, T031, T032 all run in parallel; T026 after T024+T025; T033 after T031+T032; T034+T035 after T033; T036 after T035

**Phase 5**: T037, T038, T039, T040, T042 all run in parallel; T041 after T039+T040; T043+T044 in parallel; T045 after T043+T044

**Phase 6**: T046, T047, T048 all run in parallel; T049 after T046; T050 after T047+T048

**Phase 7**: T051, T052 run in parallel; T053 after T052; T054+T055 in parallel after T051

---

## Parallel Example: Phase 4 (User Story 1)

```
# Start in parallel (different files, no dependencies):
T024: auth.schema.ts + auth.types.ts
T025: auth.repository.ts
T031: authStore.ts
T032: axios.ts

# After T024 + T025 complete:
T026: auth.service.ts

# After T026 complete:
T027: auth.controller.ts

# After T027 complete:
T028: auth.routes.ts → T029: register in app.ts

# After T031 + T032 complete (in parallel with backend):
T033: useAuth.ts → T034: LoginPage.tsx + T035: ProtectedRoute.tsx → T036: router/index.tsx

# After all complete:
T030: Postman collection update
```

---

## Implementation Strategy

### MVP First (US4 + US1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: US4 — health endpoint live
4. Complete Phase 4: US1 — login/session/logout working
5. **STOP and VALIDATE**: Test login flow end-to-end
6. Proceed to Phase 5+ for shell and UI polish

### Incremental Delivery

1. Phase 1 + Phase 2 → Server starts, Prisma schema migrated
2. Phase 3 [US4] → Health endpoint + security posture established
3. Phase 4 [US1] → Full auth flow: login, refresh, logout, lockout
4. Phase 5 [US2] → Dashboard shell with sidebar + placeholder pages
5. Phase 6 [US3] → Arabic/English RTL toggle + persistence
6. Phase 7 [US5] → Skeleton loaders across all pages
7. Phase 8 → Admin tooling + final validation

---

## Summary

| Phase | Story | Tasks | Parallelizable |
|---|---|---|---|
| 1: Setup | — | T001–T006 (6) | 5 of 6 |
| 2: Foundational | — | T007–T019 (13) | 7 of 13 |
| 3: Health & API | US4 | T020–T023 (4) | 1 of 4 |
| 4: Admin Login | US1 | T024–T036 (13) | 4 of 13 |
| 5: Dashboard Shell | US2 | T037–T045 (9) | 5 of 9 |
| 6: Language Switch | US3 | T046–T050 (5) | 3 of 5 |
| 7: Loading States | US5 | T051–T056 (6) | 2 of 6 |
| 8: Polish | — | T057–T061 (5) | 3 of 5 |
| **Total** | | **61 tasks** | **30 parallelizable** |

**Suggested MVP scope**: Complete Phases 1–4 (US4 + US1) = 36 tasks → working backend with health + auth endpoint, working login page with session management.
