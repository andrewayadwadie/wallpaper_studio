# Implementation Plan: Enhanced Apps & Media Classification

**Branch**: `015-apps-media-classification` | **Date**: 2026-03-16 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/015-apps-media-classification/spec.md`

## Summary

Extend the existing App entity with six new profile fields (about, privacy policy, terms of use, Android/iPhone share links, contact email). Add a `type` enum to Category (images/videos/image_classification) with a migration defaulting existing categories to "images". Introduce a new Classification entity for grouping images within image_classification categories. Update the upload flow with a media-type selector that filters categories by type and supports video uploads (50 MB max) with a `mediaType` field on UploadedImage. Expose app profile fields via a public read-only endpoint for mobile app consumption.

## Technical Context

**Language/Version**: TypeScript 5.4+ (both backend and frontend)
**Primary Dependencies**: Fastify 4 (backend), React 18 + Vite 5 (frontend), Prisma 5, TanStack Router/Query v5, Zustand, Shadcn/ui, Tailwind CSS 3, react-i18next, Axios
**Storage**: PostgreSQL 15+ (Prisma ORM), Redis 7+ (cache/sessions), Cloudinary (media files)
**Testing**: Vitest + Supertest (backend), Vitest + React Testing Library (frontend)
**Target Platform**: Web application (Node.js 20 LTS server, modern browsers)
**Project Type**: Full-stack web application (monorepo: `/backend` + `/frontend`)
**Performance Goals**: Standard admin dashboard — sub-second page loads, optimistic UI updates within 100ms
**Constraints**: Video uploads ≤50 MB, image uploads ≤10 MB, global rate limit 100 req/min/IP
**Scale/Scope**: Low-concurrency admin tool, single-digit concurrent users

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Clean Layered Architecture | PASS | New Classification module follows Routes → Controller → Service → Repository. App/Category/Content modules extended in-place within existing layers. Frontend classification feature under `src/features/apps-management/`. |
| II. Type-Safety Across the Stack | PASS | New Zod schemas for Classification CRUD, extended App/Category schemas. CategoryType enum defined in Prisma + mirrored as Zod union. No `any` types. |
| III. Security by Default | PASS | All admin endpoints use `verifyToken` + `verifyAdmin`. Public app profile endpoint is read-only with no mutation capability. Video uploads validated server-side. |
| IV. Observability & Error Handling | PASS | Classification deletions logged to audit_log. All new errors use AppError typed class. Upload validation errors surfaced as structured responses. |
| V. Localization-First | PASS | All new strings added to `en/common.json` and `ar/common.json`. New UI components verified in both LTR/RTL. |

**Gate result**: PASS — no violations. Proceed to Phase 0.

## Project Structure

### Documentation (this feature)

```text
specs/015-apps-media-classification/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── api.md
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
backend/
├── prisma/
│   ├── schema.prisma                          # Extended: App fields, Category type, Classification model, UploadedImage fields
│   └── migrations/
│       └── 20260316XXXXXX_apps_media_classification/  # New migration
├── src/
│   ├── modules/
│   │   ├── apps/
│   │   │   ├── apps.schema.ts                 # Extended: new app profile fields
│   │   │   ├── apps.service.ts                # Extended: handle new fields in CRUD
│   │   │   ├── apps.controller.ts             # Extended: public read-only endpoint
│   │   │   ├── apps.routes.ts                 # Extended: public route + classification routes
│   │   │   ├── categories.schema.ts           # Extended: type field in create schema
│   │   │   ├── categories.service.ts          # Extended: type handling, immutability
│   │   │   ├── categories.controller.ts       # Unchanged
│   │   │   ├── classifications.schema.ts      # NEW: Zod schemas for Classification CRUD
│   │   │   ├── classifications.controller.ts  # NEW: Classification HTTP handlers
│   │   │   └── classifications.service.ts     # NEW: Classification business logic
│   │   └── content/
│   │       ├── content.schema.ts              # Extended: mediaType, classificationId fields
│   │       ├── content.service.ts             # Extended: video validation, mediaType persistence
│   │       └── content.controller.ts          # Extended: video MIME type handling
│   └── shared/
│       └── services/
│           └── upload.service.ts              # Extended: video MIME types, 50MB limit for videos
└── tests/

frontend/
├── src/
│   ├── features/
│   │   ├── apps-management/
│   │   │   ├── components/
│   │   │   │   ├── AppFormModal.tsx            # Extended: new profile fields
│   │   │   │   ├── CategoryFormModal.tsx       # Extended: type selector (create), disabled type (edit)
│   │   │   │   ├── CategoryCard.tsx            # Extended: type badge
│   │   │   │   ├── ClassificationList.tsx      # NEW: list classifications in category
│   │   │   │   ├── ClassificationFormModal.tsx  # NEW: create/edit classification
│   │   │   │   └── ClassificationImageGrid.tsx  # NEW: images grouped by classification
│   │   │   ├── hooks/
│   │   │   │   ├── useClassifications.ts       # NEW: TanStack Query hooks for classifications
│   │   │   │   └── ... (existing hooks extended)
│   │   │   └── api/
│   │   │       └── appsManagementApi.ts       # Extended: classification endpoints, type param
│   │   └── device-upload/
│   │       ├── components/
│   │       │   ├── MediaTypeSelector.tsx       # NEW: Images/Videos toggle
│   │       │   ├── ClassificationSelect.tsx    # NEW: classification dropdown
│   │       │   ├── DropZone.tsx                # Extended: accept video MIME types
│   │       │   └── UploadForm.tsx              # Extended: classification dropdown, filtered categories
│   │       ├── hooks/
│   │       │   └── useBatchUpload.ts           # Extended: video validation, mediaType
│   │       └── api/
│   │           └── uploadApi.ts               # Extended: mediaType, classificationId params
│   ├── pages/
│   │   └── DeviceUploadPage.tsx               # Extended: media type state
│   └── shared/
│       └── i18n/
│           └── locales/
│               ├── en/common.json             # Extended: new keys
│               └── ar/common.json             # Extended: new keys
```

**Structure Decision**: Extends existing monorepo structure. Classification CRUD is added within the `apps` module (it's a sub-resource of Category). No new top-level modules needed. Frontend classification components are placed within `apps-management` feature since they're part of the manage page UX.

## Complexity Tracking

> No Constitution Check violations — this section is empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| *(none)* | | |
