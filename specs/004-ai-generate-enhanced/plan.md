# Implementation Plan: AI Image Generation Enhanced UI

**Branch**: `004-ai-generate-enhanced` | **Date**: 2026-03-08 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/004-ai-generate-enhanced/spec.md`

## Summary

Upgrade the AI image generation page from a basic 5-field form into a professional wallpaper creation studio. The frontend is extensively reworked with 15+ new components (stats row, quota bar, enhanced prompt with AI Enhance, 12-style selector, aspect ratio picker with device presets, batch generation, quality tiers, advanced options, target audience, readiness checklist, generation animation modal, recent outputs gallery, tips panel). Backend changes are minimal: update `ai.config.ts` styles from 6 to 12, and enhance `gemini.provider.ts` to inject negative prompt keywords and quality/wallpaper suffixes into the Gemini request.

## Technical Context

**Language/Version**: TypeScript 5.4+ (both backend and frontend)
**Primary Dependencies**:
- Backend: Fastify 4, Prisma 5, ioredis, @google/genai, Zod, Pino
- Frontend: React 18, Vite 5, TanStack Router v1, TanStack Query v5, React Hook Form + Zod, react-i18next, Axios, Tailwind CSS 3, Shadcn/ui, Zustand 4
**Storage**: PostgreSQL 15+ (Prisma ORM), Redis 7+ (quota + cache)
**Testing**: Vitest + React Testing Library (frontend), Jest + Supertest (backend)
**Target Platform**: Web application (desktop + mobile responsive)
**Project Type**: Web application (monorepo: `/backend` + `/frontend`)
**Performance Goals**: Generate animation modal appears within 100ms of click; readiness checklist updates synchronously with input; page load < 3s
**Constraints**: 500-char prompt limit; 50 images/day quota; sequential batch generation (not parallel); native `<input type="color">` only (no third-party color picker)
**Scale/Scope**: Single-user dashboard; up to 8 images per batch; 12 styles; 9 audience chips; 4 device brands

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | Status | Notes |
|---|-----------|--------|-------|
| I | Clean Layered Architecture | PASS | Frontend: new components under `features/ai-generate/components/`. Backend: changes only in `ai.config.ts` (config) and `gemini.provider.ts` (provider layer). No cross-layer violations. |
| II | Type-Safety Across the Stack | PASS | All new form fields typed via Zod schemas. `GenerateRequest` schema extended for new fields. No `any` types. Prompt enrichment logic uses typed config objects. |
| III | Security by Default | PASS | No new endpoints exposed. Prompt enrichment happens server-side (negative keywords injected in provider, not exposed to client). Existing auth/rate-limit/helmet unchanged. No user HTML rendering (no XSS risk). |
| IV | Observability & Error Handling | PASS | Batch failures logged per-item. Existing errorHandler covers all new paths. Generation animation modal reflects API errors. Toast notifications on success/failure preserved. |
| V | Localization-First | PASS | All new UI strings added to both `en/common.json` and `ar/common.json` under `aiGenerate` namespace. RTL layout verified for new components. |

**Result**: All 5 principles PASS. No violations to justify. Proceeding to Phase 0.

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
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
backend/
├── src/
│   └── modules/
│       └── ai/
│           ├── ai.config.ts          # UPDATE: 6→12 styles
│           ├── ai.schema.ts          # UPDATE: extend GenerateRequest with quality suffix
│           ├── ai.controller.ts      # No changes needed
│           ├── ai.service.ts         # No changes needed (prompt enrichment in provider)
│           ├── ai.repository.ts      # No changes needed
│           ├── ai.routes.ts          # No changes needed
│           └── providers/
│               └── gemini.provider.ts # UPDATE: inject negative keywords + quality/wallpaper suffix

frontend/
├── src/
│   ├── pages/
│   │   └── AiGeneratePage.tsx        # UPDATE: major rework — new layout, form fields, sidebar
│   ├── features/
│   │   └── ai-generate/
│   │       ├── api/
│   │       │   └── aiApi.ts          # UPDATE: add new request fields to interface
│   │       ├── hooks/
│   │       │   ├── useGenerateImage.ts    # UPDATE: batch generation logic
│   │       │   └── useGenerationHistory.ts # No changes needed
│   │       └── components/
│   │           ├── GenerationForm.tsx      # UPDATE: major rework with new sections
│   │           ├── StyleSelector.tsx       # UPDATE: 6→12 styles with emoji chips
│   │           ├── SizeSelector.tsx        # RENAME/REPLACE: → AspectRatioPicker.tsx
│   │           ├── ProviderToggle.tsx      # No changes (keep existing)
│   │           ├── GeneratedImagePreview.tsx # No changes needed
│   │           ├── GenerationHistory.tsx   # No changes needed
│   │           ├── AddToAppModal.tsx       # No changes needed
│   │           ├── StatsRow.tsx            # NEW: 4 stat cards
│   │           ├── QuotaBar.tsx            # NEW: progress bar + countdown
│   │           ├── PromptInput.tsx         # NEW: textarea + counter + AI Enhance + checklist
│   │           ├── AspectRatioPicker.tsx   # NEW: ratio cards + device presets
│   │           ├── BatchSelector.tsx       # NEW: 1/2/4/8 button group
│   │           ├── QualitySelector.tsx     # NEW: Standard/High/Ultra HD cards
│   │           ├── AdvancedOptions.tsx     # NEW: collapsible section container
│   │           ├── TextInImage.tsx         # NEW: toggle + text/position/style inputs
│   │           ├── SeedControl.tsx         # NEW: seed input + random + lock
│   │           ├── ColorPaletteLock.tsx    # NEW: up to 4 color swatches
│   │           ├── ReferenceImage.tsx      # NEW: tabs with Coming Soon badges
│   │           ├── AudienceSelector.tsx    # NEW: 9 audience chips
│   │           ├── ReadinessCheck.tsx      # NEW: sidebar checklist
│   │           ├── GenerateModal.tsx       # NEW: full-screen animation modal
│   │           ├── RecentOutputs.tsx       # NEW: 3x2 thumbnail gallery
│   │           └── WallpaperTips.tsx       # NEW: static tips card
│   └── shared/
│       └── i18n/
│           └── locales/
│               ├── en/common.json    # UPDATE: add ~80 new aiGenerate keys
│               └── ar/common.json    # UPDATE: add ~80 new aiGenerate keys
```

**Structure Decision**: Web application monorepo (Option 2). Frontend-heavy feature with minimal backend changes. All new frontend components live under `frontend/src/features/ai-generate/components/`. Backend changes limited to 2 files in `backend/src/modules/ai/`.

## Complexity Tracking

> No constitution violations detected. Table not needed.
