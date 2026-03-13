# Quickstart: Full-Stack Test Suite (SPEC 014)

**Branch**: `014-test-suite` | **Date**: 2026-03-13

---

## Prerequisites

```bash
docker start wallpaper-postgres wallpaper-redis
# Create test database (one-time setup)
docker exec -i wallpaper-postgres psql -U postgres -c "CREATE DATABASE wallpaper_studio_test;" 2>/dev/null || true
docker exec -i wallpaper-postgres psql -U postgres wallpaper_studio_test < backend/prisma/migrations/20260305220306_init/migration.sql 2>/dev/null || true
```

---

## Running Tests

### Backend Unit Tests

```bash
cd backend
npm test
# or with coverage:
npm run test:coverage
```

Runs in-process (no server needed). Uses `wallpaper_studio_test` DB. Mocks Gemini + Cloudinary.

### Frontend Component Tests

```bash
cd frontend
npm test
# or with UI:
npm run test:ui
```

Runs in `jsdom`. Mocks `react-i18next`, `axios`.

### E2E Tests

```bash
# Requires both servers running:
docker start wallpaper-postgres wallpaper-redis
cd backend && npm run dev &
cd frontend && npm run dev &

# Run tests:
npx playwright test
# or headed (see browser):
npx playwright test --headed
# specific file:
npx playwright test e2e/tests/auth.spec.ts
```

---

## Test Scenarios

### 1. Auth — login happy path
1. Navigate to `http://localhost:5173`
2. E2E test logs in as `admin@example.com` / `Admin1234!`
3. **Confirm**: redirected to `/dashboard`, sidebar is visible

### 2. Auth — 401 on protected endpoint (backend test)
1. Send `GET /api/v1/auth/me` without Authorization header
2. **Confirm**: 401 response with `{ success: false, message: 'Authentication required' }`

### 3. PromptInput — AI Enhance prepends system prompt (frontend test)
1. Render `<PromptInput value="sunset" onChange={fn} />`
2. Click the AI Enhance button
3. **Confirm**: `onChange` called with value starting with "You are a mobile wallpaper image generation specialist"

### 4. PromptInput — no duplication (frontend test)
1. Render with value already containing system prompt prefix
2. Click AI Enhance
3. **Confirm**: `onChange` called with identical value (no duplication)

### 5. AI Generate — validates empty prompt (backend test)
1. `POST /api/v1/ai/generate` with `prompt: ''`
2. **Confirm**: 422 response with validation error on `prompt` field

### 6. Apps — CRUD happy path (backend test)
1. `POST /api/v1/apps` → 201 with app id
2. `GET /api/v1/apps` → 200 with app in list
3. `DELETE /api/v1/apps/:id` → 200
4. `GET /api/v1/apps` → app no longer in list

### 7. E2E — create app and category
1. Navigate to `/dashboard/manage`
2. Click "New App", fill name, submit
3. **Confirm**: new app appears in list
4. Click into app, create category
5. **Confirm**: category appears under app

### 8. E2E — AI image generation (mocked)
1. Navigate to `/dashboard/ai`
2. Type "forest at night", click Generate
3. **Confirm**: mock image URL appears in results panel

---

## Files Created

| File | Purpose |
|---|---|
| `backend/vitest.config.ts` | Vitest config (node environment, ioredis alias) |
| `backend/src/test/setup.ts` | Global beforeAll/afterAll (test DB) |
| `backend/src/test/helpers.ts` | `createTestApp()`, `seedUser()`, `getAuthToken()` |
| `backend/src/test/fixtures.ts` | TEST_USER, TEST_APP, TEST_CATEGORY constants |
| `backend/src/modules/auth/__tests__/auth.test.ts` | Auth endpoint tests |
| `backend/src/modules/ai/__tests__/ai.test.ts` | AI generate endpoint tests |
| `backend/src/modules/apps/__tests__/apps.test.ts` | Apps CRUD tests |
| `backend/src/modules/apps/__tests__/categories.test.ts` | Categories CRUD tests |
| `backend/src/modules/content/__tests__/content.test.ts` | Content/images tests |
| `frontend/vitest.config.ts` | Vitest config (jsdom environment) |
| `frontend/src/test/setup.ts` | RTL + jest-dom setup |
| `frontend/src/test/mocks/i18n.ts` | react-i18next mock |
| `frontend/src/features/ai-generate/components/__tests__/PromptInput.test.tsx` | PromptInput tests |
| `frontend/src/features/auth/components/__tests__/LoginForm.test.tsx` | Login form tests |
| `e2e/playwright.config.ts` | Playwright config |
| `e2e/tests/auth.spec.ts` | Login E2E |
| `e2e/tests/ai-generate.spec.ts` | AI generation E2E |
| `e2e/tests/apps-management.spec.ts` | Apps/categories E2E |
| `e2e/tests/device-upload.spec.ts` | Device upload E2E |
| `e2e/tests/unsplash-browser.spec.ts` | Unsplash browser E2E |
| `e2e/helpers/auth.ts` | Playwright login helper + storageState |
