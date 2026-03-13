# Implementation Plan: AI Image Generation Enhanced UI

**Branch**: `004-ai-generate-enhanced` | **Date**: 2026-03-08 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/004-ai-generate-enhanced/spec.md`

## Summary

Upgrade the AI image generation page into a professional wallpaper creation studio with 37 categorized visual styles, advanced prompt controls (text overlay, color palette, seed), reference image influence via Gemini multimodal, batch generation, target audience selection, and stats/quota feedback. The backend gains a reference image upload endpoint and Gemini multimodal integration for image description extraction.

## Technical Context

**Language/Version**: TypeScript 5.4+
**Primary Dependencies**: Fastify 4, React 18, Vite 5, TanStack Router v1, TanStack Query v5, Zustand, React Hook Form + Zod, react-i18next, Axios, Tailwind CSS 3, @google/genai (Gemini SDK), Cloudinary SDK, Prisma 5
**Storage**: PostgreSQL 15+ (Prisma ORM), Redis 7+ (ioredis for cache/quota)
**Testing**: Vitest + React Testing Library (frontend), Jest + Supertest (backend)
**Target Platform**: Web (desktop + mobile responsive)
**Project Type**: Web application (monorepo: backend + frontend)
**Performance Goals**: Generate modal appears <100ms, API response <30s, page load <2s
**Constraints**: 5 MB max reference image upload, 500-char prompt limit, 50/day quota default
**Scale/Scope**: Single admin user, ~50 generations/day, 37 styles, 9 audience types

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Design Check

| # | Principle | Status | Notes |
|---|-----------|--------|-------|
| I | Clean Layered Architecture | PASS | New reference image endpoint follows Routes -> Controller -> Service -> Provider pattern in `backend/src/modules/ai/`. Frontend components in `frontend/src/features/ai-generate/`. |
| II | Type-Safety Across the Stack | PASS | All new form state uses Zod schemas. Backend request validation via Zod. `ai.config.ts` uses `as const` for type inference. No `any` types. |
| III | Security by Default | PASS | File upload endpoint requires auth (JWT). File size validated server-side (5 MB). Temp files cleaned up after processing. No user-supplied HTML rendered. |
| IV | Observability & Error Handling | PASS | Generation failures logged with context. Batch failures noted per-item. Upload errors return structured error envelope. |
| V | Localization-First | PASS | All 80+ new UI strings externalized to en/ar common.json under `aiGenerate` namespace. Style labels, category names, and all UI text use i18n keys. |

**Gate Result**: ALL PASS - proceeding to Phase 0.

### Post-Design Check

| # | Principle | Status | Notes |
|---|-----------|--------|-------|
| I | Clean Layered Architecture | PASS | Reference image endpoint follows Routes -> Controller -> Service -> Provider. `describeImage()` lives in gemini.provider.ts (provider layer). Temp file management in service layer. |
| II | Type-Safety Across the Stack | PASS | New Zod schemas for reference-upload (multipart), reference-url (body), and updated generate request (referenceId, influenceType, strength). ReferenceImageState typed interface in frontend. |
| III | Security by Default | PASS | Reference upload requires auth. File type validated server-side (MIME check). File size enforced (5 MB). Temp files auto-cleaned. No user HTML rendered. URL fetching done server-side (no SSRF via user-controlled URLs to internal services). |
| IV | Observability & Error Handling | PASS | Reference upload failures logged. Multimodal API errors caught and logged. Generation proceeds without reference if description extraction fails (graceful degradation). |
| V | Localization-First | PASS | Reference image UI strings added to both en/ar locales. All 37 style labels + 6 category names in both languages. |

**Post-Design Gate Result**: ALL PASS.

## Project Structure

### Documentation (this feature)

```text
specs/004-ai-generate-enhanced/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── api-contracts.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
backend/
├── src/
│   └── modules/
│       └── ai/
│           ├── ai.config.ts          # 37 styles + sizes + providers (UPDATED)
│           ├── ai.schema.ts          # Zod schemas: generate, history, reference upload (UPDATED)
│           ├── ai.routes.ts          # Routes: generate, history, quota, form-data, reference upload (UPDATED)
│           ├── ai.controller.ts      # Request/response mapping (UPDATED)
│           ├── ai.service.ts         # Business logic: prompt enrichment, reference processing (UPDATED)
│           ├── ai.repository.ts      # DB operations (existing)
│           └── providers/
│               ├── gemini.provider.ts    # Imagen generation + multimodal description (UPDATED)
│               └── nanoBanana.provider.ts # Stub (existing)

frontend/
├── src/
│   ├── pages/
│   │   └── AiGeneratePage.tsx        # Main page layout (UPDATED)
│   ├── features/
│   │   └── ai-generate/
│   │       ├── api/
│   │       │   └── aiApi.ts          # API client functions (UPDATED)
│   │       ├── hooks/
│   │       │   ├── useGenerateImage.ts   # Generation mutation + form data queries (UPDATED)
│   │       │   └── useReferenceImage.ts  # Reference image upload/URL hook (NEW)
│   │       ├── components/
│   │       │   ├── GenerationForm.tsx        # Main form container (UPDATED)
│   │       │   ├── PromptInput.tsx           # Prompt textarea + counter + AI Enhance (NEW)
│   │       │   ├── StyleSelector.tsx         # 37 styles grouped by category (NEW)
│   │       │   ├── AspectRatioPicker.tsx     # Ratio cards + device presets (NEW)
│   │       │   ├── BatchSelector.tsx         # Batch count selector (NEW)
│   │       │   ├── QualitySelector.tsx       # Quality tier radio cards (NEW)
│   │       │   ├── AdvancedOptions.tsx       # Collapsible section wrapper (NEW)
│   │       │   ├── TextOverlayControl.tsx    # Toggle + text + position + style (NEW)
│   │       │   ├── SeedControl.tsx           # Seed input + random + lock (NEW)
│   │       │   ├── ColorPaletteControl.tsx   # Color swatches up to 4 (NEW)
│   │       │   ├── ReferenceImageControl.tsx # Upload/URL tabs + influence + strength (NEW)
│   │       │   ├── AudienceSelector.tsx      # 9 audience chips (NEW)
│   │       │   ├── GenerateModal.tsx         # Full-screen progress animation (NEW)
│   │       │   ├── StatsRow.tsx              # 4 stat cards (NEW)
│   │       │   ├── QuotaBar.tsx              # Progress bar + countdown (NEW)
│   │       │   ├── GeneratedImagePreview.tsx  # Preview panel (EXISTING)
│   │       │   ├── AddToAppModal.tsx          # Add-to-app modal (EXISTING)
│   │       │   └── GenerationHistory.tsx      # History panel (EXISTING)
│   │       └── utils/
│   │           ├── buildEnrichedPrompt.ts # Prompt composition (EXISTING, UPDATED)
│   │           └── validateForm.ts       # Form validation (EXISTING, UPDATED)
│   └── shared/
│       └── i18n/
│           └── locales/
│               ├── en/common.json    # English translations (UPDATED)
│               └── ar/common.json    # Arabic translations (UPDATED)
```

**Structure Decision**: Follows existing monorepo conventions. All backend changes are within the existing `modules/ai/` module. All frontend changes are within the existing `features/ai-generate/` feature folder. No new modules or top-level folders needed.

## Complexity Tracking

> No constitution violations found. Table not needed.
