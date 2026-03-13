# Research: Full-Stack Test Suite

**Feature**: 014-test-suite | **Date**: 2026-03-13

---

## 1. Backend Testing Framework: Vitest vs Jest

**Decision**: Vitest (not Jest, which the constitution currently lists).

**Rationale**: The constitution lists Jest + Supertest for backend, but Vitest is the better fit for this monorepo:
- Both frontend (Vite) and backend already use TypeScript/ESM natively; Vitest requires zero transform config
- Single testing framework across both layers reduces mental overhead and dependency sprawl
- Vitest's `vi.mock()` API is a drop-in replacement for Jest's `jest.mock()`
- Vitest runs ~2–3x faster than Jest for TypeScript projects with no Babel transform

**Alternatives considered**:
- Keep Jest (constitution-compliant) — rejected because it requires Babel transform for ESM/TypeScript and adds complexity with no functional benefit
- Mocha + Chai — rejected, too low-level for this project's scale

**Constitution deviation**: Minor — Vitest replaces Jest in the tech stack. Justified by better TypeScript/ESM compatibility and monorepo consistency.

---

## 2. Fastify In-Process Testing Pattern

**Decision**: Use `fastify.inject()` for all backend tests — no real HTTP server started.

**Pattern**:
```ts
// test/helpers.ts
import { buildApp } from '../src/app.js'

export async function createTestApp() {
  const app = await buildApp()
  await app.ready()
  return app
}
```
- `beforeAll`: build and ready the app
- `afterAll`: `await app.close()`
- Each test calls `app.inject({ method, url, payload, headers })`
- Response has `.statusCode`, `.json()`, `.body`

**Rationale**: No port binding, no race conditions, no need for `supertest`. Fastify's inject is synchronous over the event loop and covers all middleware, auth, and validation.

---

## 3. Backend Test Database Isolation

**Decision**: Dedicated test database (`wallpaper_studio_test`) + `deleteMany` cleanup per test suite (not per individual test). No pg-level transaction wrapping.

**Rationale**: The user chose "transaction rollback" but Prisma 5 does not support true test-level transaction rollback without a pg raw-connection hack. The practical equivalent is:
1. A `TEST_DATABASE_URL` env var pointing to `wallpaper_studio_test` in the same Docker container
2. `beforeAll`: run `prisma migrate deploy` against test DB
3. `beforeAll` in each test file: seed required fixtures
4. `afterAll` in each test file: delete all seeded records via `prisma.deleteMany()`

This achieves the same isolation goal (no cross-test data leakage) with zero infrastructure overhead.

**Creating the test DB**:
```bash
docker exec -i wallpaper-postgres psql -U postgres -c "CREATE DATABASE wallpaper_studio_test;"
docker exec -i wallpaper-postgres psql -U postgres wallpaper_studio_test < backend/prisma/migrations/20260305220306_init/migration.sql
```

**Alternatives considered**:
- `jest-prisma` transaction-per-test wrapper — not available for Vitest; the vitest equivalent requires custom `beforeEach`/`afterEach` hooks with `pg` raw connection, which breaks Prisma's connection pooling
- Testcontainers — overkill for a single-developer local test run; adds significant test startup time

---

## 4. Redis Mocking

**Decision**: `ioredis-mock` package for all backend unit tests.

**Pattern**:
```ts
// vitest.config.ts
export default defineConfig({
  test: {
    alias: { 'ioredis': 'ioredis-mock' }
  }
})
```
Or in `vi.mock()` per file. The `ioredis-mock` package implements the full ioredis API in memory, making it transparent.

**Rationale**: Avoids a real Redis connection in tests; `ioredis-mock` supports all commands used (get, set, setex, incr, decr, expireat).

---

## 5. Frontend Test Setup

**Decision**: Vitest + `jsdom` environment + `@testing-library/react` + `@testing-library/user-event` + `@testing-library/jest-dom`.

**vitest.config.ts**:
```ts
export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  }
})
```

**setup.ts**:
```ts
import '@testing-library/jest-dom'
import { cleanup } from '@testing-library/react'
afterEach(cleanup)
```

**TanStack Router**: Create a `renderWithRouter()` helper that wraps components with `createMemoryHistory` + `RouterProvider`. Required only for components that read route params or navigate.

**react-i18next**: Mock the `useTranslation` hook to return `(key) => key` so tests assert on i18n keys, not translated strings.

---

## 6. Playwright E2E Setup

**Decision**: Playwright at the repo root in an `e2e/` directory. Tests run against live `localhost:3001` (backend) and `localhost:5173` (frontend).

**Mock strategy**: Use `page.route()` to intercept Gemini API calls forwarded through the backend. Since the frontend calls `POST /api/v1/ai/generate` and the backend calls Gemini, mock at the frontend network level by intercepting the `/api/v1/ai/generate` request and returning a fixture response.

**Playwright config**:
```ts
// playwright.config.ts
export default defineConfig({
  testDir: './e2e/tests',
  use: {
    baseURL: 'http://localhost:5173',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: [
    { command: 'cd backend && npm run dev', url: 'http://localhost:3001/api/v1/health', reuseExistingServer: true },
    { command: 'cd frontend && npm run dev', url: 'http://localhost:5173', reuseExistingServer: true },
  ]
})
```

**Rationale**: `reuseExistingServer: true` lets developers run servers manually and still use Playwright without restarting them.

---

## 7. Test Auth Token Strategy

**Decision**: For backend tests, create a test user in `beforeAll`, then call `POST /api/v1/auth/login` via `app.inject()` to get a real JWT. Pass it as `Authorization: Bearer <token>` in protected-route tests.

**Rationale**: Using real JWT generation (not mocked) catches auth middleware bugs. The test user is created directly via `prisma.user.create()` with a bcrypt-hashed password in the test setup.

For E2E, use Playwright's `storageState` to persist the login cookie across tests in a suite.

---

## 8. Packages to Install

**Backend** (`cd backend && npm install --save-dev`):
```
vitest @vitest/coverage-v8 ioredis-mock
```

**Frontend** (`cd frontend && npm install --save-dev`):
```
vitest @vitest/coverage-v8 @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom @vitejs/plugin-react
```
(Note: `@vitejs/plugin-react` may already be installed as it's required for Vite)

**E2E** (repo root `npm install --save-dev`):
```
@playwright/test
```
Then: `npx playwright install chromium`
