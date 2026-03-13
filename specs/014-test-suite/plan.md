# Implementation Plan: Full-Stack Test Suite

**Branch**: `014-test-suite` | **Date**: 2026-03-13 | **Spec**: [spec.md](./spec.md)

## Summary

Three-layer test suite for the Wallpaper Studio monorepo: (1) backend integration tests using Vitest + Fastify injection covering all API modules, with a dedicated test database and mocked external services; (2) frontend component unit tests using Vitest + React Testing Library covering critical components per feature area; (3) Playwright E2E tests covering 5 critical user journeys with network-level mocking of AI/Cloudinary calls. Any bugs discovered during test authoring are fixed and covered by regression tests before completion.

---

## Technical Context

**Language/Version**: TypeScript 5.4+ (both layers)
**Primary Dependencies**:
- Backend tests: Vitest, `ioredis-mock`, Fastify `app.inject()`, Prisma 5
- Frontend tests: Vitest, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`
- E2E: `@playwright/test`, Chromium
**Storage**: Dedicated `wallpaper_studio_test` PostgreSQL database (same Docker container); no schema changes
**Testing**: Vitest (backend + frontend), Playwright (E2E)
**Target Platform**: Local development (Windows 10, Node.js 20 LTS)
**Performance Goals**: Backend suite < 30s, frontend suite < 15s (SC-003/SC-004)
**Constraints**: No real Gemini/Cloudinary calls in automated tests; test DB isolated from dev DB
**Scale/Scope**: ~10 backend test files, ~5 frontend test files, ~5 E2E spec files; estimated 60–80 test cases total

---

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Clean Layered Architecture | ✅ Pass | Test files mirror module structure; no test helper imports business logic directly |
| II. Type-Safety | ✅ Pass | All test helpers and fixtures are fully typed TypeScript |
| III. Security by Default | ✅ Pass | No security surface changes; test DB credentials in `.env.test` (not committed) |
| IV. Observability & Error Handling | ✅ Pass | Vitest reporter and Playwright HTML report provide structured output |
| V. Localization-First | ✅ Pass | `useTranslation` mocked in frontend tests; tests assert on i18n keys |

**One minor deviation**: Constitution lists "Testing (backend): Jest + Supertest". This plan uses **Vitest** instead of Jest. Justified: Vitest is TypeScript-native, ESM-compatible, and consistent with the frontend's Vite setup. No transform configuration needed. Vitest's `vi.mock()` is a drop-in Jest replacement.

---

## Project Structure

### Documentation (this feature)

```text
specs/014-test-suite/
├── plan.md              ← this file
├── research.md          ← Phase 0 ✓
├── data-model.md        ← Phase 1 ✓
├── quickstart.md        ← Phase 1 ✓
└── tasks.md             ← /speckit.tasks (not yet created)
```

### Source Code (changes only)

```text
backend/
├── vitest.config.ts              (new)
├── .env.test                     (new — test DB URL)
└── src/
    └── test/
        ├── setup.ts              (new — global beforeAll/afterAll)
        ├── helpers.ts            (new — createTestApp, seedUser, getAuthToken)
        └── fixtures.ts           (new — TEST_USER, TEST_APP, TEST_CATEGORY)
    └── modules/
        ├── auth/__tests__/
        │   └── auth.test.ts      (new)
        ├── ai/__tests__/
        │   └── ai.test.ts        (new)
        └── apps/__tests__/
            ├── apps.test.ts      (new)
            ├── categories.test.ts (new)
            └── content.test.ts   (new)

frontend/
├── vitest.config.ts              (new)
└── src/
    └── test/
        ├── setup.ts              (new — RTL + jest-dom)
        └── mocks/
            └── i18n.ts           (new — useTranslation mock)
    └── features/
        ├── ai-generate/components/__tests__/
        │   └── PromptInput.test.tsx  (new)
        └── auth/components/__tests__/
            └── LoginForm.test.tsx    (new — if LoginPage has form component)

e2e/                              (new directory at repo root)
├── playwright.config.ts          (new)
├── helpers/
│   └── auth.ts                   (new — login helper, storageState)
└── tests/
    ├── auth.spec.ts              (new)
    ├── ai-generate.spec.ts       (new)
    ├── apps-management.spec.ts   (new)
    ├── device-upload.spec.ts     (new)
    └── unsplash-browser.spec.ts  (new)
```

**Structure Decision**: Backend and frontend tests live co-located with their modules under `__tests__/` subdirectories (following the existing feature-folder pattern). E2E tests live in a top-level `e2e/` directory since they span the full stack.

---

## Complexity Tracking

> One justified deviation from constitution:

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Vitest instead of Jest (backend) | TypeScript/ESM native — no Babel transform; consistent with frontend Vite toolchain | Jest requires `ts-jest` or Babel transform + additional config to handle `.js` ESM imports in Fastify modules |
