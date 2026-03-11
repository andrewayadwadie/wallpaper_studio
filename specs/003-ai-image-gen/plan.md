# Implementation Plan: AI Image Generation

**Branch**: `003-ai-image-gen` | **Date**: 2026-03-06 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/003-ai-image-gen/spec.md`

## Summary

Add a full-stack AI Image Generation page to the Wallpaper Studio dashboard. Admins can generate wallpaper images via Google Gemini (Imagen) or Nano Banana 2, with images uploaded to Cloudinary for permanent hosting. Generated images are persisted in PostgreSQL and browsable from a history panel. A soft daily quota (50/day) prevents runaway API costs.

## Technical Context

**Language/Version**: TypeScript 5.4+ (backend + frontend — existing project)
**Primary Dependencies**:
- Backend (new): `@google/generative-ai`, `cloudinary`, Nano Banana 2 via REST (axios)
- Frontend (new): no new libraries — uses existing TanStack Query, React Hook Form + Zod, Zustand, Shadcn/ui
**Storage**: PostgreSQL 15 (new `generated_images` table) + Redis 7 (5-min generation cache + daily quota counter)
**Testing**: Jest + Supertest (backend), Vitest + RTL (frontend) — existing setup
**Target Platform**: Node.js 20 LTS backend, React 18 + Vite 5 frontend — existing monorepo
**Project Type**: Web application (monorepo — existing)
**Performance Goals**: Generation response <= 60s (AI provider SLA); cache hit returns in <200ms
**Constraints**: Daily limit 50 images/day enforced server-side; 500-char prompt cap at API + UI; Cloudinary credentials never exposed to frontend
**Scale/Scope**: Single admin user currently; quota tracking per-day in Redis

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Clean Layered Architecture | PASS | New module backend/src/modules/ai/ with routes -> controller -> service -> repository. Frontend: src/features/ai-generate/ |
| II. Type-Safety | PASS | All AI request/response shapes validated with Zod; Prisma model authoritative for GeneratedImage |
| III. Security by Default | PASS | All 3 AI routes protected by verifyToken; Cloudinary + AI API keys in env vars only; Redis daily quota |
| IV. Observability | PASS | AI provider errors logged via Pino + AppError; Cloudinary upload failures handled; generation events in DB |
| V. Localization-First | PASS | All new UI strings in en/common.json and ar/common.json; RTL verified for form, preview, modal, history |

**Constitution Amendment Required**: Two new packages added to approved tech stack (backend-only):
- `cloudinary` — image hosting SDK
- `@google/generative-ai` — Gemini/Imagen API SDK
- Nano Banana 2 — HTTP via existing axios (no new SDK)

## Project Structure

### Documentation (this feature)

```
specs/003-ai-image-gen/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── ai-generate.md
│   ├── ai-styles.md
│   └── ai-sizes.md
└── tasks.md
```

### Source Code

```
backend/
├── src/
│   ├── modules/
│   │   └── ai/
│   │       ├── ai.routes.ts
│   │       ├── ai.controller.ts
│   │       ├── ai.service.ts
│   │       ├── ai.repository.ts
│   │       ├── ai.schema.ts
│   │       └── providers/
│   │           ├── gemini.provider.ts
│   │           └── nanoBanana.provider.ts
│   └── shared/
│       └── lib/
│           └── cloudinary.ts
├── prisma/
│   └── schema.prisma  (ADD GeneratedImage model)
└── .env  (ADD GEMINI_API_KEY, CLOUDINARY_* vars)

frontend/
└── src/
    ├── features/
    │   └── ai-generate/
    │       ├── components/
    │       │   ├── GenerationForm.tsx
    │       │   ├── StyleSelector.tsx
    │       │   ├── SizeSelector.tsx
    │       │   ├── ProviderToggle.tsx
    │       │   ├── GeneratedImagePreview.tsx
    │       │   ├── AddToAppModal.tsx
    │       │   └── GenerationHistory.tsx
    │       ├── hooks/
    │       │   ├── useGenerateImage.ts
    │       │   └── useGenerationHistory.ts
    │       └── api/
    │           └── aiApi.ts
    ├── pages/
    │   └── AiGeneratePage.tsx
    ├── router/
    │   └── index.tsx  (ADD /ai-generate route)
    ├── layouts/
    │   └── Sidebar.tsx  (ADD nav item)
    └── shared/
        └── i18n/
            └── locales/
                ├── en/common.json  (ADD ai-generate keys)
                └── ar/common.json  (ADD ar translations)
```

**Structure Decision**: Extends existing monorepo with new `ai` backend module and `ai-generate` frontend feature, following the same pattern as `auth` and `health` modules.

## Complexity Tracking

No constitution violations. New packages are backend-only and align with external integration requirements.

## Implementation Notes (from Research)

### Gemini / Imagen API
- **Package**: `@google/genai` (NOT `@google/generative-ai` — that legacy package has no `generateImages` method)
- **Model**: `imagen-3.0-generate-001`
- **Response**: base64 string (no URL returned) — must decode and upload to Cloudinary
- **Sizes**: aspect ratio presets only (`9:16`, `1:1`, `16:9`) — no pixel dimensions accepted
- **Free tier**: ~2 RPM, ~50 RPD — aligns with our 50/day quota

### Nano Banana 2
- **Status**: No publicly accessible service found under this name; Banana.dev shut down in 2023
- **Plan**: Implement a `ImageGenerationProvider` interface; build a stub for Nano Banana 2 that returns a clear "not configured" error. Update only `nanoBanana.provider.ts` once the API details are confirmed by the user.
- **Action required from user**: Please confirm the actual Nano Banana 2 API endpoint, authentication method, and request format before implementation of that provider.

### Cloudinary
- Accepts base64 data URI: `data:image/png;base64,{base64string}`
- Returns `secure_url` (permanent HTTPS) and `public_id` — store both
- Upload on backend only; credentials never reach frontend

### New .env variables required
```
GEMINI_API_KEY=...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
CLOUDINARY_UPLOAD_PRESET=...
NANO_BANANA_API_KEY=...          # Add when confirmed
NANO_BANANA_API_URL=...          # Add when confirmed
```
