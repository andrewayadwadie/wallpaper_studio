# Implementation Plan: Unsplash Topic Browser

**Branch**: `006-unsplash-topic-browser` | **Date**: 2026-03-09 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/006-unsplash-topic-browser/spec.md`

---

## Summary

Add an Unsplash Topic Browser page to the Wallpaper Studio dashboard. Users browse images via horizontally scrollable topic/category chips (sourced from Unsplash Topics API), use a debounced search bar, and interact with a detail modal to either download images (with ToS-compliant tracking) or assign them to a mobile app category with an optional "Top Rated" flag. All Unsplash API calls are proxied through an authenticated Fastify backend; a new `content` module handles image assignment persistence with duplicate prevention.

---

## Technical Context

**Language/Version**: TypeScript 5.4+ (backend + frontend)
**Primary Dependencies**:
- Backend: Fastify 4, `unsplash-js`, Prisma 5, Zod, ioredis
- Frontend: React 18, TanStack Query v5, TanStack Router v1, Axios, react-i18next, Tailwind CSS 3
**Storage**: PostgreSQL 15+ (1 new table: `image_assignments`; `apps`/`categories` from SPEC 005 or created here); Redis 7+ (topic cache 1hr, photo cache 5min, search cache 3min)
**Testing**: TypeScript compilation (`tsc --noEmit`); manual E2E via quickstart.md scenarios
**Target Platform**: Web dashboard (desktop-first, existing layout)
**Performance Goals**: Categories load <2s; category switch <2s; search result <1s post-debounce; Load More <1.5s
**Constraints**: Unsplash demo: 50 req/hour → Redis caching mandatory; perPage max 30
**Scale/Scope**: Single admin user base; 5 new backend endpoints; 1 new content endpoint; ~12 new frontend components; 1 new page

---

## Constitution Check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Clean Layered Architecture | ✅ PASS | `unsplash` module (proxy) + `content` module (persistence) are separate; each follows Routes→Controller→Service; frontend under `src/features/unsplash-topic-browser/` |
| II. Type-Safety | ✅ PASS | All responses typed via `unsplash-js`; Zod schemas for all endpoints; `z.infer<>` for derived types; no `any` |
| III. Security by Default | ✅ PASS | `UNSPLASH_ACCESS_KEY` server-only (FR-014); all endpoints behind `verifyToken`; duplicate prevention at DB level |
| IV. Observability & Error Handling | ✅ PASS | Unsplash 403 → `AppError(429, 'UNSPLASH_RATE_LIMITED')`; P2002 → `AppError(409, 'DUPLICATE_ASSIGNMENT')`; download registration failure logged but non-blocking (FR-012) |
| V. Localization-First | ✅ PASS | All UI strings under `unsplash` namespace in `locales/{en,ar}/common.json`; RTL layout verified per SC-008 |

**No violations.**

---

## Project Structure

### Documentation (this feature)

```text
specs/006-unsplash-topic-browser/
├── plan.md           ← this file
├── research.md       ← Phase 0 output
├── data-model.md     ← Phase 1 output
├── quickstart.md     ← Phase 1 output
├── contracts/
│   └── api.md        ← Phase 1 output
└── tasks.md          ← Phase 2 output (/speckit.tasks)
```

### Source Code

```text
backend/
├── prisma/
│   └── schema.prisma                         ← ADD: ImageAssignment model; App+Category if not from SPEC 005
├── src/
│   ├── modules/
│   │   ├── unsplash/                         ← ADD to existing or CREATE if not from SPEC 005
│   │   │   ├── unsplash.routes.ts            ← ADD: /categories, /photos, /photo/:id, /download/:id
│   │   │   ├── unsplash.controller.ts        ← ADD: getCategories, getPhotosByTopic, getPhoto, triggerDownload
│   │   │   ├── unsplash.service.ts           ← ADD: getTopics(), getPhotosByTopic(), getPhoto(), triggerDownload()
│   │   │   ├── unsplash.schema.ts            ← ADD: PhotosByTopicSchema, TriggerDownloadSchema
│   │   │   └── unsplash.types.ts             ← ADD: UnsplashTopic interface
│   │   ├── content/                          ← NEW MODULE
│   │   │   ├── content.routes.ts
│   │   │   ├── content.controller.ts
│   │   │   ├── content.service.ts
│   │   │   └── content.schema.ts
│   │   └── apps/                             ← ADD if not from SPEC 005
│   │       ├── apps.routes.ts
│   │       ├── apps.controller.ts
│   │       └── apps.service.ts
│   └── server.ts                             ← ADD: register content routes at /api/v1/content
├── postman/
│   └── wallpaper-studio.json                 ← ADD: 6 new request entries

frontend/
├── src/
│   ├── features/
│   │   └── unsplash-topic-browser/           ← NEW FEATURE
│   │       ├── api/
│   │       │   └── unsplashTopicApi.ts
│   │       ├── components/
│   │       │   ├── CategoryChips.tsx
│   │       │   ├── SearchBar.tsx
│   │       │   ├── PhotoGrid.tsx
│   │       │   ├── PhotoCard.tsx
│   │       │   ├── SkeletonCard.tsx
│   │       │   ├── PhotoDetailModal.tsx
│   │       │   └── AssignToAppPanel.tsx
│   │       └── hooks/
│   │           ├── useUnsplashTopics.ts
│   │           ├── usePhotosByTopic.ts
│   │           ├── useUnsplashSearch.ts
│   │           ├── usePhotoDetail.ts
│   │           └── useAssignImage.ts
│   ├── pages/
│   │   └── UnsplashTopicBrowserPage.tsx
│   ├── router/
│   │   └── index.tsx                         ← ADD: /dashboard/unsplash route
│   ├── layouts/
│   │   └── DashboardLayout.tsx               ← ADD: sidebar nav item
│   └── shared/
│       └── i18n/
│           └── locales/
│               ├── en/common.json            ← ADD: unsplash namespace strings
│               └── ar/common.json            ← ADD: Arabic translations
```

**Structure Decision**: Web application monorepo. New `unsplash` module additions + new `content` module on backend. New `unsplash-topic-browser` feature on frontend.

---

## Architecture Decisions

### Backend

1. **unsplash module additions**: 4 new endpoints added to existing `unsplash` module (or newly created). `getTopics()` → Unsplash Topics API; `getPhotosByTopic()` → `/topics/:id/photos`; `getPhoto()` → `/photos/:id`; `triggerDownload()` → `photos.trackDownload()` fire-and-forget.
2. **content module**: New self-contained module. `POST /api/v1/content/images` creates `ImageAssignment`. Catches Prisma P2002 → `AppError(409, 'DUPLICATE_ASSIGNMENT')`.
3. **Redis caching**: Topics 1hr (`unsplash:topics`), photo-by-topic 5min (`unsplash:topic:{id}:page:{n}`), search 3min (`unsplash:search:{q}:page:{n}`), single photo 5min (`unsplash:photo:{id}`).
4. **apps module**: Reuse from SPEC 005 or create minimal `GET /api/v1/apps`.

### Frontend

1. **Page state machine**: `mode: 'topic' | 'search'`, `selectedTopicId`, `searchQuery`, `photos[]` (accumulated), `page`, `hasMore`.
2. **CategoryChips**: `useUnsplashTopics()`; first chip auto-selected on mount; horizontal scroll; active chip highlighted.
3. **SearchBar**: 300ms debounce; on input → `mode='search'`, reset photos/page; on clear → `mode='topic'`, restore last topic.
4. **PhotoGrid + Load More**: Accumulates photos across pages; "Load More" visible when `hasMore=true`.
5. **PhotoDetailModal**: On card click → `usePhotoDetail(id)` fetches full details; renders full image, credits, actions.
6. **AssignToAppPanel**: Inside detail modal; app dropdown → category dropdown → Top Rated checkbox → confirm; 409 shows inline "Already added to this category".

---

## New Environment Variable

| Variable | Required | Notes |
|----------|----------|-------|
| `UNSPLASH_ACCESS_KEY` | Yes | Add to `backend/.env` if not already present from SPEC 005 |

---

## Key Implementation Notes

- `downloadLocation` from photo response MUST be passed through to frontend and sent back in `POST /download/:id` — it is photo-specific.
- `GET /api/v1/unsplash/photo/:id` is called on modal open, not on card render.
- `AssignToAppPanel` must show 409 "Already added to this category" **inline** (not a toast) so user can change selection.
- All `PhotoCard` components must show photographer name (FR-013, Unsplash attribution policy).
- The `content` module is intentionally general-purpose for future reuse.
- Postman collection update is a required deliverable.

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

[Extract from feature spec: primary requirement + technical approach from research]

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: [e.g., Python 3.11, Swift 5.9, Rust 1.75 or NEEDS CLARIFICATION]  
**Primary Dependencies**: [e.g., FastAPI, UIKit, LLVM or NEEDS CLARIFICATION]  
**Storage**: [if applicable, e.g., PostgreSQL, CoreData, files or N/A]  
**Testing**: [e.g., pytest, XCTest, cargo test or NEEDS CLARIFICATION]  
**Target Platform**: [e.g., Linux server, iOS 15+, WASM or NEEDS CLARIFICATION]
**Project Type**: [e.g., library/cli/web-service/mobile-app/compiler/desktop-app or NEEDS CLARIFICATION]  
**Performance Goals**: [domain-specific, e.g., 1000 req/s, 10k lines/sec, 60 fps or NEEDS CLARIFICATION]  
**Constraints**: [domain-specific, e.g., <200ms p95, <100MB memory, offline-capable or NEEDS CLARIFICATION]  
**Scale/Scope**: [domain-specific, e.g., 10k users, 1M LOC, 50 screens or NEEDS CLARIFICATION]

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

[Gates determined based on constitution file]

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
# [REMOVE IF UNUSED] Option 1: Single project (DEFAULT)
src/
├── models/
├── services/
├── cli/
└── lib/

tests/
├── contract/
├── integration/
└── unit/

# [REMOVE IF UNUSED] Option 2: Web application (when "frontend" + "backend" detected)
backend/
├── src/
│   ├── models/
│   ├── services/
│   └── api/
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   └── services/
└── tests/

# [REMOVE IF UNUSED] Option 3: Mobile + API (when "iOS/Android" detected)
api/
└── [same as backend above]

ios/ or android/
└── [platform-specific structure: feature modules, UI flows, platform tests]
```

**Structure Decision**: [Document the selected structure and reference the real
directories captured above]

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
