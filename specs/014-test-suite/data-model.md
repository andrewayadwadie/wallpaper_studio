# Data Model: Full-Stack Test Suite

**Feature**: 014-test-suite | **Date**: 2026-03-13

> No database schema changes. No new client-side state. This document covers only the test fixture data and mock structures used across the three test layers.

---

## Test Fixtures

Fixtures are deterministic seed values created in `beforeAll` / destroyed in `afterAll` for each test file.

### TestUser

Used in all backend tests that require authentication.

```ts
// backend/src/test/fixtures.ts
export const TEST_USER = {
  email: 'test@example.com',
  password: 'Test1234!',      // raw — hashed before DB insert
  role: 'ADMIN',
}
```

Created via `prisma.user.create()` with bcrypt-hashed password. Deleted in `afterAll`.

---

### TestApp

Used in apps-management and categories backend tests.

```ts
export const TEST_APP = {
  name: 'Test App',
  description: 'Created for test suite',
}
```

---

### TestCategory

Used in categories and image-assignment tests.

```ts
export const TEST_CATEGORY = {
  name: 'Test Category',
  // appId: resolved at test time from TestApp.id
}
```

---

## Mocks

### GeminiProviderMock

Replaces `GeminiProvider` in backend unit tests for the AI module.

```ts
vi.mock('../providers/gemini.provider.js', () => ({
  GeminiProvider: vi.fn().mockImplementation(() => ({
    generate: vi.fn().mockResolvedValue({
      base64Image: 'iVBORw0KGgo=',   // minimal valid base64 PNG
      mimeType: 'image/png',
    }),
    describeImage: vi.fn().mockResolvedValue('Mock description'),
  })),
}))
```

---

### CloudinaryMock

Replaces Cloudinary uploader in backend AI tests.

```ts
vi.mock('cloudinary', () => ({
  v2: {
    uploader: {
      upload: vi.fn().mockResolvedValue({
        secure_url: 'https://res.cloudinary.com/test/image/upload/mock.png',
        public_id: 'wallpaper-studio/generated/mock',
      }),
    },
  },
}))
```

---

### RedisMock

Replaced globally via Vitest alias — `ioredis` → `ioredis-mock`. No per-test setup needed. The mock resets between tests via `beforeEach(() => redis.flushall())`.

---

### i18nMock (Frontend)

Used in React component tests. Returns the i18n key as the translation value.

```ts
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', dir: () => 'ltr' },
  }),
}))
```

---

### PlaywrightAIMock (E2E)

Intercepts `POST /api/v1/ai/generate` at the browser network layer.

```ts
await page.route('**/api/v1/ai/generate', (route) => {
  route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      success: true,
      data: {
        id: 'mock-uuid',
        cloudinaryUrl: 'https://res.cloudinary.com/test/image/upload/mock.png',
        prompt: 'test prompt',
        style: 'cinematic',
        size: '1080x1920',
        provider: 'gemini',
        createdAt: new Date().toISOString(),
        cached: false,
      },
      message: 'Image generated successfully',
    }),
  })
})
```

---

## Test Environment Variables

New env vars required for the test layer (added to `backend/.env.test`):

| Variable | Value | Purpose |
|---|---|---|
| `TEST_DATABASE_URL` | `postgresql://postgres:password@localhost:5434/wallpaper_studio_test` | Dedicated test DB |
| `NODE_ENV` | `test` | Disables Pino pretty-print, enables test mode |
| `GEMINI_DEV_MOCK` | `true` | Backend already has mock mode; used as fallback |
