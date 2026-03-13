# Feature Specification: Full-Stack Test Suite

**Feature Branch**: `014-test-suite`
**Created**: 2026-03-13
**Status**: Draft
**Input**: User description: "create test for whole project backend and frontend and discover the issues in each track and solve it"

## Clarifications

### Session 2026-03-13

- Q: Which database isolation strategy should backend tests use — transaction rollback per test or a separate test database? → A: Transaction rollback per test (each test wraps DB operations in a transaction rolled back on teardown; no separate container needed)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Backend Unit & Integration Tests (Priority: P1)

A developer runs the backend test suite and gets a pass/fail report covering authentication, AI generation, apps/categories management, device upload, and Unsplash browser endpoints. Any failing tests point directly to regressions or bugs in the Fastify API layer.

**Why this priority**: The backend API is the source of truth for all features. Broken endpoints silently corrupt data or return wrong responses. Catching these first prevents cascading failures in the UI.

**Independent Test**: Can be fully tested by running `npm test` inside `/backend` with no frontend or browser required, and the report shows pass/fail per module.

**Acceptance Scenarios**:

1. **Given** the backend is not running, **When** a developer runs the backend test command, **Then** all auth, AI, apps, categories, and upload endpoint tests run and produce a pass/fail summary
2. **Given** a valid admin user exists, **When** the auth login endpoint is called with correct credentials, **Then** the test asserts a 200 response with access token and httpOnly refresh cookie
3. **Given** an invalid prompt is submitted to the AI generate endpoint, **When** Zod validation runs, **Then** the test asserts a 422 response with field-level errors
4. **Given** an unauthenticated request is made to a protected endpoint, **When** the request is processed, **Then** the test asserts a 401 response

---

### User Story 2 - Frontend Component Unit Tests (Priority: P2)

A developer runs the frontend unit test suite and gets a report covering critical React components: authentication forms, AI generate page controls, apps management tables, device upload dropzone, and prompt input behavior.

**Why this priority**: Component tests catch UI logic bugs (validation, state, rendering) without needing a browser or backend, enabling fast feedback on every code change.

**Independent Test**: Can be fully tested by running `npm test` inside `/frontend` with no backend or browser required.

**Acceptance Scenarios**:

1. **Given** the PromptInput component, **When** a user types text, **Then** the test asserts the textarea value updates and the AI Enhance button is always enabled
2. **Given** the PromptInput component, **When** AI Enhance is clicked on empty field, **Then** the test asserts the wallpaper system prompt is inserted as the full value
3. **Given** the PromptInput component, **When** AI Enhance is clicked twice, **Then** the test asserts the system prompt prefix appears exactly once (no duplication)
4. **Given** the login form, **When** an empty form is submitted, **Then** the test asserts validation errors appear for required fields

---

### User Story 3 - End-to-End Tests (Priority: P2)

A developer runs the Playwright E2E suite against a locally running full stack (backend + frontend + Docker services) and gets a report covering the 5 critical user journeys: login, AI image generation, app/category management, device image upload, and Unsplash browser.

**Why this priority**: E2E tests validate the complete user experience including real network calls, navigation, and visual feedback — bugs that unit tests miss.

**Independent Test**: Can be fully tested by running the Playwright command with both services running, and the report shows pass/fail per journey with screenshots on failure.

**Acceptance Scenarios**:

1. **Given** the app is running, **When** a user navigates to the login page and submits valid credentials, **Then** the test asserts redirect to the dashboard and sidebar is visible
2. **Given** the user is logged in, **When** a user types a prompt and clicks Generate, **Then** the test asserts a generated image appears in the results panel
3. **Given** the user is on the Manage Apps page, **When** a user creates a new app, **Then** the test asserts the new app appears in the list
4. **Given** the user is on the Device Upload page, **When** a user drops an image file, **Then** the test asserts the upload card shows progress and completes

---

### User Story 4 - Discovered Bug Fixes (Priority: P1)

During test authoring, any bugs discovered in the existing codebase (wrong status codes, broken API paths, missing validations, broken component logic) are fixed as part of this feature, with the corresponding test asserting the correct behavior.

**Why this priority**: Tests without fixes leave the codebase in a broken state. Discovery and remediation are paired deliverables.

**Independent Test**: Each bug fix is accompanied by a test that was previously failing and now passes.

**Acceptance Scenarios**:

1. **Given** a discovered bug, **When** the fix is applied, **Then** the corresponding test transitions from fail to pass
2. **Given** the full test suite runs after all fixes, **Then** 0 test failures remain

---

### Edge Cases

- What happens when the backend is unavailable during E2E tests — tests should fail with a clear error, not hang indefinitely
- How does the system handle running tests against a database with stale data — each backend test runs inside a database transaction that is automatically rolled back on teardown; no data persists between tests and no extra database container is required
- What if the AI provider (Gemini) is unavailable during E2E — E2E tests mock the AI response to avoid external dependencies and rate limits

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Backend tests MUST cover all HTTP endpoints across auth, AI generation, apps management, categories, device upload, and Unsplash browser modules
- **FR-002**: Backend tests MUST run without a real running server (in-process Fastify injection)
- **FR-003**: Frontend component tests MUST cover PromptInput, login form, and at least one component per major feature area
- **FR-004**: The test suite MUST assert correct HTTP status codes, response envelope structure (`{ success, data, message }`), and validation error shapes
- **FR-005**: E2E tests MUST cover the 5 critical user journeys: login, AI generation, app management, device upload, Unsplash browser
- **FR-006**: E2E tests MUST mock external AI provider calls to avoid real API usage during automated runs
- **FR-007**: Any bug discovered during test authoring MUST be fixed before the test suite is considered complete
- **FR-008**: All tests MUST be runnable with a single command per layer (`npm test` for backend, `npm test` for frontend, `npx playwright test` for E2E)
- **FR-009**: The test suite MUST produce a machine-readable report (pass/fail counts, test names, failure details)
- **FR-010**: Backend tests MUST use per-test transaction rollback — each test wraps its database operations in a transaction that is rolled back on teardown, requiring no separate test database or manual cleanup

### Key Entities

- **Test Suite**: Collection of test files organized by layer (backend unit, frontend unit, E2E)
- **Test Fixture**: Seeded data (users, apps, categories) used to set up deterministic test state
- **Mock**: Replacement for external services (Gemini API, Cloudinary) used in unit and E2E tests to prevent real API calls

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of existing backend API endpoints have at least one test covering the happy path
- **SC-002**: 100% of discovered bugs during test authoring are fixed and have a corresponding regression test
- **SC-003**: The full backend test suite completes in under 30 seconds
- **SC-004**: The full frontend unit test suite completes in under 15 seconds
- **SC-005**: E2E tests cover all 5 critical user journeys with screenshot capture on failure
- **SC-006**: Zero test failures on the final run after all bug fixes are applied
- **SC-007**: A developer can onboard and run all three test layers with instructions from a single quickstart document

## Assumptions

- Docker services (PostgreSQL, Redis) are available for integration-level backend tests
- A test admin user can be seeded deterministically before the test run
- External services (Gemini, Cloudinary) are mocked in unit and E2E tests; only integration smoke tests (optional, excluded from CI) call real APIs
- The existing codebase compiles cleanly with TypeScript before tests are written
- E2E tests run against `localhost:5173` (frontend) and `localhost:3001` (backend)
