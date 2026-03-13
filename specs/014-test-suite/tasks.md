# Tasks: Full-Stack Test Suite

**Input**: Design documents from `/specs/014-test-suite/`
**Branch**: `014-test-suite`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ quickstart.md ✅

**Scope**: 3 layers — backend (Vitest + Fastify inject), frontend (Vitest + RTL), E2E (Playwright). New files only; no existing source files modified except `package.json` scripts. Bugs discovered during testing are fixed in their source files (US4).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no peer dependencies)
- **[Story]**: User story this task belongs to
- All backend paths relative to `backend/`, frontend paths relative to `frontend/`, E2E paths relative to repo root

---

## Phase 1: Setup

**Purpose**: Install test dependencies and create test database. No source code changes.

- [X] T001 Install backend test dependencies: `cd backend && npm install --save-dev vitest @vitest/coverage-v8 ioredis-mock`
- [X] T002 Install frontend test dependencies: `cd frontend && npm install --save-dev vitest @vitest/coverage-v8 @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom`
- [X] T003 Install Playwright at repo root: `npm init -y 2>/dev/null; npm install --save-dev @playwright/test && npx playwright install chromium`
- [X] T004 Create test database in Docker: `docker exec -i wallpaper-postgres psql -U postgres -c "CREATE DATABASE wallpaper_studio_test;" && docker exec -i wallpaper-postgres psql -U postgres wallpaper_studio_test < backend/prisma/migrations/20260305220306_init/migration.sql`
- [X] T005 Add test scripts to `backend/package.json` — add `"test": "vitest run"` and `"test:watch": "vitest"` and `"test:coverage": "vitest run --coverage"` to the scripts section
- [X] T006 Add test scripts to `frontend/package.json` — add `"test": "vitest run"` and `"test:watch": "vitest"` and `"test:coverage": "vitest run --coverage"` to the scripts section

**Checkpoint**: `cd backend && npm test` and `cd frontend && npm test` both resolve (may have 0 test files initially — that is OK).

---

## Phase 2: Foundational

**Purpose**: Create shared test infrastructure used by all user story phases. Must complete before any test files are written.

- [X] T007 Create `backend/vitest.config.ts`: configure `environment: 'node'`, `globals: false`, `include: ['src/**/__tests__/**/*.test.ts']`, alias `ioredis` → `ioredis-mock` via `resolve.alias`
- [X] T008 Create `backend/.env.test` with content: `TEST_DATABASE_URL=postgresql://postgres:password@localhost:5434/wallpaper_studio_test` and `NODE_ENV=test` and `GEMINI_DEV_MOCK=true`
- [X] T009 Create `backend/src/test/helpers.ts`: export `createTestApp()` that calls `buildApp()` from `src/app.ts` and returns an initialized Fastify instance; export `getAuthToken(app, email, password)` that calls `app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } })` and returns the access token from the JSON response
- [X] T010 Create `backend/src/test/fixtures.ts`: export `TEST_USER = { email: 'test@wallpaper.test', password: 'Test1234!', passwordHash: '$2b$10$...' }` — generate the hash by running `node -e "const bcrypt=require('bcrypt'); bcrypt.hash('Test1234!',10).then(console.log)"` and hardcode the result; export `TEST_APP = { name: 'Test App' }` and `TEST_CATEGORY = { name: 'Test Category' }`
- [X] T011 Create `backend/src/test/setup.ts`: in `beforeAll` create the test DB Prisma client using `TEST_DATABASE_URL` env var and export it as `testPrisma`; in `afterAll` call `testPrisma.$disconnect()`; export a `seedTestUser()` function that creates a user with `TEST_USER` data and returns the user record; export a `cleanupTestUser()` that deletes by email
- [X] T012 Create `frontend/vitest.config.ts`: configure `environment: 'jsdom'`, `globals: true`, `setupFiles: ['./src/test/setup.ts']`, include react plugin (`@vitejs/plugin-react`)
- [X] T013 Create `frontend/src/test/setup.ts`: import `@testing-library/jest-dom`; import `{ cleanup }` from `@testing-library/react`; add `afterEach(cleanup)`
- [X] T014 Create `frontend/src/test/mocks/i18n.ts`: `vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }) }))` — export as a side-effect module to be imported in test files
- [X] T015 Create `e2e/playwright.config.ts`: set `testDir: './e2e/tests'`, `use: { baseURL: 'http://localhost:5173', screenshot: 'only-on-failure', video: 'retain-on-failure' }`, configure two `webServer` entries with `reuseExistingServer: true` — one for backend at `http://localhost:3001/api/v1/health`, one for frontend at `http://localhost:5173`
- [X] T016 Create `e2e/helpers/auth.ts`: export `loginAsAdmin(page)` that navigates to `/`, fills email `admin@example.com` and password `Admin1234!`, clicks submit, and waits for navigation to `/dashboard`; export `saveAdminState(page, path)` that calls `page.context().storageState({ path })`

**Checkpoint**: `backend/src/test/helpers.ts`, `backend/src/test/fixtures.ts`, `backend/src/test/setup.ts`, `frontend/src/test/setup.ts`, `e2e/playwright.config.ts` all exist and `cd backend && npx tsc --noEmit` passes.

---

## Phase 3: User Story 1 — Backend Tests (Priority: P1)

**Goal**: All backend API endpoints have passing tests covering happy path and key error cases.

**Independent Test**: `cd backend && npm test` runs and produces a pass/fail report. No frontend or browser required.

- [X] T017 [P] [US1] Create `backend/src/modules/auth/__tests__/auth.test.ts`: import `createTestApp`, `seedTestUser`, `cleanupTestUser` from test helpers; in `beforeAll` seed test user and build app; in `afterAll` cleanup user and close app. Write tests: (1) `POST /api/v1/auth/login` with valid credentials → 200, `{ success: true, data: { accessToken } }`, `set-cookie` header with refresh token; (2) `POST /api/v1/auth/login` with wrong password → 401; (3) `POST /api/v1/auth/login` with missing fields → 422; (4) `GET /api/v1/auth/me` with valid Bearer token → 200 with user data; (5) `GET /api/v1/auth/me` without token → 401; (6) `POST /api/v1/auth/logout` with valid session → 200
- [X] T018 [P] [US1] Create `backend/src/modules/ai/__tests__/ai.test.ts`: mock `GeminiProvider` and Cloudinary uploader using `vi.mock()` as documented in `data-model.md`; seed test user and get auth token in `beforeAll`. Write tests: (1) `POST /api/v1/ai/generate` with valid payload (prompt, style, size, provider) → 200 with `{ success: true, data: { id, cloudinaryUrl } }`; (2) `POST /api/v1/ai/generate` with empty prompt → 422 with validation error on `prompt` field; (3) `POST /api/v1/ai/generate` without auth → 401; (4) `GET /api/v1/ai/quota` with auth → 200 with `{ used, limit, remaining }`; (5) `GET /api/v1/ai/history` with auth → 200 with `{ items: [], total: 0 }`; (6) `GET /api/v1/ai/styles` → 200 with array of style names; (7) `GET /api/v1/ai/sizes` → 200 with array of size values
- [X] T019 [P] [US1] Create `backend/src/modules/apps/__tests__/apps.test.ts`: seed test user and get auth token in `beforeAll`; delete created apps in `afterEach`. Write tests: (1) `GET /api/v1/apps` with auth → 200 with `{ success: true, data: { apps: [] } }`; (2) `POST /api/v1/apps` with `{ name: 'My App' }` → 201 with app `id`; (3) `POST /api/v1/apps` without auth → 401; (4) `POST /api/v1/apps` with empty name → 422; (5) `GET /api/v1/apps/:id` for existing app → 200; (6) `PUT /api/v1/apps/:id` with new name → 200 with updated name; (7) `DELETE /api/v1/apps/:id` → 200; (8) `GET /api/v1/apps/:id` after delete → 404
- [X] T020 [P] [US1] Create `backend/src/modules/apps/__tests__/categories.test.ts`: seed test user + create a test app in `beforeAll`; delete categories in `afterEach`. Write tests: (1) `GET /api/v1/apps/:appId/categories` → 200 with empty array; (2) `POST /api/v1/apps/:appId/categories` with `{ name: 'Cat' }` → 201 with category `id`; (3) `POST /api/v1/apps/:appId/categories` without auth → 401; (4) `PUT /api/v1/apps/:appId/categories/:id` with new name → 200; (5) `DELETE /api/v1/apps/:appId/categories/:id` → 200; (6) `POST /api/v1/apps/nonexistent-uuid/categories` → 404 or 422
- [X] T021 [P] [US1] Create `backend/src/modules/unsplash/__tests__/unsplash.test.ts`: mock the `unsplash-js` client using `vi.mock('unsplash-js')` to return fixture photo data. Write tests: (1) `GET /api/v1/unsplash/topics` with auth → 200 with topics array; (2) `GET /api/v1/unsplash/photos?topic=nature` with auth → 200 with photos array; (3) `GET /api/v1/unsplash/topics` without auth → 401. Also check that routes exist and return the expected envelope `{ success, data, message }` shape

**Checkpoint**: `cd backend && npm test` — all 5 test files run, assertions pass, no 500 errors from missing mocks.

---

## Phase 4: User Story 2 — Frontend Component Tests (Priority: P2)

**Goal**: Critical frontend components have passing unit tests covering key behaviors.

**Independent Test**: `cd frontend && npm test` runs and produces a pass/fail report. No backend required.

- [X] T022 [P] [US2] Create `frontend/src/features/ai-generate/components/__tests__/PromptInput.test.tsx`: import `{ render, screen, fireEvent }` from `@testing-library/react`; import `../frontend/src/test/mocks/i18n.ts` side-effect; import `PromptInput`. Write tests: (1) renders textarea and AI Enhance button; (2) typing in textarea calls `onChange` with the full value (no slicing); (3) clicking AI Enhance on empty field calls `onChange` with a value starting with `'You are a mobile wallpaper image generation specialist'`; (4) clicking AI Enhance on a field that already starts with the system prompt prefix calls `onChange` with the SAME value (dedup — no prepend); (5) clicking AI Enhance on `'sunset over mountains'` calls `onChange` with a value containing both the system prompt AND `'sunset over mountains'`; (6) AI Enhance button has no `disabled` attribute regardless of value length; (7) checklist indicator `aiGenerate.prompt.checklist.subjectMood` shows green color class when value.length >= 20
- [X] T023 [P] [US2] Create `frontend/src/pages/__tests__/LoginPage.test.tsx`: import `{ render, screen, fireEvent, waitFor }` from `@testing-library/react`; mock `axios` with `vi.mock('axios')`; mock TanStack Router's `useNavigate` with `vi.mock('@tanstack/react-router')`; import `../frontend/src/test/mocks/i18n.ts`. Write tests: (1) renders email and password fields and a submit button; (2) submitting empty form shows validation errors (email required, password required); (3) submitting with invalid email format shows email validation error; (4) successful login (mock axios returning `{ data: { success: true, data: { accessToken: 'tok' } } }`) calls navigate to `/dashboard`; (5) failed login (mock axios throwing 401) shows an error message

**Checkpoint**: `cd frontend && npm test` — both test files run and all assertions pass.

---

## Phase 5: User Story 3 — E2E Tests (Priority: P2)

**Goal**: 5 critical user journeys pass in a real browser with servers running.

**Independent Test**: `npx playwright test` from repo root with both servers running.

- [X] T024 [US3] Create `e2e/tests/auth.spec.ts`: import `{ test, expect }` from `@playwright/test`; import `loginAsAdmin` helper. Write tests: (1) unauthenticated visit to `/` redirects to login page; (2) login with valid credentials (`admin@example.com` / `Admin1234!`) redirects to `/dashboard` and sidebar contains navigation links; (3) login with wrong password stays on login page and shows an error message; (4) after login, refresh the page and user remains authenticated (session persisted)
- [X] T025 [P] [US3] Create `e2e/tests/ai-generate.spec.ts`: use `page.route('**/api/v1/ai/generate', ...)` to return mock response as defined in `data-model.md`. Write tests: (1) navigate to `/dashboard/ai`, AI Generate page loads with prompt textarea visible; (2) type a prompt and click Generate — mock intercept fires, result image URL appears in the generated image preview; (3) click AI Enhance button on a typed prompt — textarea value starts with the wallpaper system prompt prefix; (4) click AI Enhance on already-enhanced prompt — value is unchanged (no duplication)
- [X] T026 [P] [US3] Create `e2e/tests/apps-management.spec.ts`: use `loginAsAdmin` and persist auth state via `storageState`. Write tests: (1) navigate to `/dashboard/manage`, apps list page loads; (2) click "New App", fill name, submit — new app card appears in the list; (3) click into app, click "New Category", fill name, submit — category appears in the category list; (4) delete a category — category disappears from list; (5) delete the app — app disappears from the apps list
- [X] T027 [P] [US3] Create `e2e/tests/device-upload.spec.ts`: use `page.route('**/api/v1/content/images/upload', ...)` to return mock upload response. Write tests: (1) navigate to `/dashboard/upload`, device upload page loads with dropzone visible; (2) simulate file drop (use `page.dispatchEvent` or input file upload) — file card appears in the batch grid; (3) confirm upload button submits and shows completion state
- [X] T028 [P] [US3] Create `e2e/tests/unsplash-browser.spec.ts`: use `page.route('**/api/v1/unsplash/**', ...)` to return mock photo data. Write tests: (1) navigate to `/dashboard/unsplash`, page loads with search bar visible; (2) mock returns photos — photo cards appear in the grid; (3) click a photo card — photo detail or assign panel appears

**Checkpoint**: `npx playwright test` from repo root with both servers running — all 5 spec files produce pass results with no unhandled exceptions.

---

## Phase 6: User Story 4 — Bug Discovery & Fixes (Priority: P1)

**Goal**: Any test failures from Phases 3–5 are diagnosed, fixed in source files, and re-confirmed passing.

**Independent Test**: After fixes, full test run `cd backend && npm test && cd ../frontend && npm test && cd .. && npx playwright test` produces 0 failures.

- [X] T029 [US4] Run `cd backend && npm test` and capture all failures. For each failing test: read the failing assertion, identify the root cause in the source module, apply a minimal fix to the source file (NOT the test file), and re-run until that test passes. Document each bug found in a comment block at the top of the relevant `__tests__/*.test.ts` file (format: `// BUG FIXED: description — root cause — fix applied`)
- [X] T030 [US4] Run `cd frontend && npm test` and capture all failures. Same process: diagnose root cause in the source component/utility, apply minimal fix, re-run until green. Document each fix as above
- [X] T031 [US4] Run `npx playwright test` and capture all failures. For E2E failures: distinguish between (a) app bug — fix source code; (b) test setup issue — fix test helper/mock; (c) timing issue — add `await waitFor` or explicit assertion with retry. Re-run until all 5 spec files pass

**Checkpoint**: `cd backend && npm test` → 0 failures. `cd frontend && npm test` → 0 failures. `npx playwright test` → 0 failures.

---

## Phase 7: Polish

**Purpose**: Final validation and cleanup.

- [ ] T032 Run the full three-layer test suite in sequence: `cd backend && npm test && echo "BACKEND PASS" && cd ../frontend && npm test && echo "FRONTEND PASS" && cd .. && npx playwright test && echo "E2E PASS"` — confirm all three PASS lines print
- [X] T033 Add a repo-root `package.json` (or update existing) with a `"test:all"` script that runs all three layers in sequence: `"test:all": "cd backend && npm test && cd frontend && npm test && cd .. && npx playwright test"`
- [ ] T034 Verify `quickstart.md` instructions match the actual commands that work — update any paths or commands in `specs/014-test-suite/quickstart.md` that differ from the final implementation

**Checkpoint**: All three test layers produce 0 failures. Feature complete.

---

## Dependencies & Execution Order

- **T001–T006** → install deps first (sequential)
- **T007–T016** → foundational infra (sequential — each builds on previous)
- **T017–T021** → backend tests (parallelizable — different files)
- **T022–T023** → frontend tests (parallelizable — different files, independent of T017–T021)
- **T024** → auth E2E first (login helper used by other E2E tests)
- **T025–T028** → remaining E2E (parallelizable after T024)
- **T029–T031** → bug fixes (sequential per layer, after each layer's tests written)
- **T032–T034** → polish (after all fixes complete)

**Parallel opportunities**:
- T017, T018, T019, T020, T021 — all can run simultaneously (separate files)
- T022, T023 — can run simultaneously with each other AND with T017–T021 (separate codebases)
- T025, T026, T027, T028 — can run simultaneously after T024

---

## Implementation Strategy

### MVP (backend tests only — Phase 3)
1. T001, T005, T007, T008, T009, T010, T011 — backend infra
2. T017, T018, T019, T020, T021 — backend test files
3. T029 — fix backend bugs found

### Full delivery
Complete all phases T001–T034 in order, parallelizing within each phase.

---

## Summary

| Metric | Value |
|---|---|
| Total tasks | 34 |
| Phase 1 (Setup) | 6 |
| Phase 2 (Foundational) | 10 |
| Phase 3 (US1 — Backend tests, P1) | 5 |
| Phase 4 (US2 — Frontend tests, P2) | 2 |
| Phase 5 (US3 — E2E tests, P2) | 5 |
| Phase 6 (US4 — Bug fixes, P1) | 3 |
| Phase 7 (Polish) | 3 |
| Parallelizable tasks [P] | 12 |
| Backend test files created | 5 |
| Frontend test files created | 2 |
| E2E spec files created | 5 |
| Source files modified (bug fixes) | TBD during T029–T031 |
