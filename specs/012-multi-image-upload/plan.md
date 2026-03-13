# Implementation Plan: Multi-Image Upload

**Branch**: `012-multi-image-upload` | **Date**: 2026-03-13 | **Spec**: [spec.md](./spec.md)

## Summary

Extend the existing Device Image Upload page (SPEC 008) to accept and upload multiple files in a single session. The backend endpoint (`POST /api/v1/content/upload`) is reused unchanged. All changes are **frontend-only**: the single-file flow is replaced with a queue-based batch flow featuring a file card grid, bounded concurrency (max 5 simultaneous), per-card progress/status, a top-level batch counter, and per-card retry. No new Prisma migrations, no new backend routes.

---

## Technical Context

**Language/Version**: TypeScript 5.4+ (frontend only)
**Primary Dependencies**: React 18, TanStack Query v5, Axios, react-i18next, Tailwind CSS 3, Shadcn/ui
**Storage**: N/A (frontend only — backend storage unchanged from SPEC 008)
**Testing**: Vitest + React Testing Library
**Target Platform**: Web browser (same dashboard environment as SPEC 008)
**Project Type**: Web application — single-page dashboard feature
**Performance Goals**: Batch of 50 files renders without UI freeze; 10× 5 MB files uploaded in <60s on broadband
**Constraints**: Max 5 concurrent uploads (bounded pool); max 50 files per batch; 10 MB per file; global rate limit 100 req/min/IP
**Scale/Scope**: Admin-only feature; single user at a time per browser session

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Clean Layered Architecture | ✅ Pass | New feature folder `features/device-upload/` — hooks, components, api sub-folders. No cross-layer imports. |
| II. Type-Safety | ✅ Pass | All new types defined with TypeScript; `FileEntry` union type; no `any`. |
| III. Security by Default | ✅ Pass | Backend endpoint unchanged (verifyToken, rate-limit). Frontend reuses existing Axios interceptors. |
| IV. Observability & Error Handling | ✅ Pass | Per-card error states, retry, navigation guard. TanStack Query error handler already configured globally. |
| V. Localization-First | ✅ Pass | All new strings added to `en/common.json` and `ar/common.json` before components use them. |

No violations. Complexity Tracking table not required.

---

## Project Structure

### Documentation (this feature)

```text
specs/012-multi-image-upload/
├── plan.md              ← this file
├── research.md          ← Phase 0
├── data-model.md        ← Phase 1
├── quickstart.md        ← Phase 1
├── contracts/
│   └── upload-api.md    ← Phase 1
└── tasks.md             ← /speckit.tasks (not yet created)
```

### Source Code (changes only)

```text
frontend/src/features/device-upload/
├── api/
│   └── uploadApi.ts           (unchanged)
├── components/
│   ├── DropZone.tsx            (modified — accept multiple, append mode)
│   ├── FileCard.tsx            (NEW — replaces FilePreview; card with status/progress/retry)
│   ├── BatchGrid.tsx           (NEW — responsive grid + Clear All)
│   ├── BatchProgressCounter.tsx(NEW — "X of Y uploading… Z complete")
│   ├── UploadForm.tsx          (unchanged — shared assignment form)
│   ├── UploadProgressBar.tsx   (unchanged — reused inside FileCard)
│   └── UploadSuccessState.tsx  (modified — summary banner variant)
├── hooks/
│   ├── useUploadImage.ts       (unchanged — single-file hook, still used by FileCard)
│   └── useBatchUpload.ts       (NEW — queue manager + concurrency pool)
└── types/
    └── batch.ts                (NEW — FileEntry, BatchState types)

frontend/src/pages/
└── DeviceUploadPage.tsx        (modified — replaced single-file flow with batch flow)

frontend/src/shared/i18n/locales/en/common.json   (modified — new upload.batch.* keys)
frontend/src/shared/i18n/locales/ar/common.json   (modified — Arabic translations)
```

**Structure Decision**: Web application (Option 2). Frontend feature-folder pattern per constitution Principle I. Backend untouched.

---

## Complexity Tracking

> No violations — table not required.
