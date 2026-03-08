# Implementation Plan: Unsplash Image Browser

**Branch**: `005-unsplash-browser` | **Date**: 2026-03-09 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/005-unsplash-browser/spec.md`

---

## Summary

Add an Unsplash Image Browser page to the Wallpaper Studio dashboard. The feature connects to the Unsplash API via a secure backend proxy, providing trending photo browsing, keyword search with pagination, curated collection browsing, full-resolution image download (with ToS-compliant download tracking), and saving of image references into user-defined App/Category structures stored in PostgreSQL.

---

## Technical Context

**Language/Version**: TypeScript 5.4+ (backend + frontend)
**Primary Dependencies**:
- Backend: Fastify 4, `unsplash-js` (Unsplash SDK), Prisma 5, Zod, ioredis
- Frontend: React 18, TanStack Query v5, TanStack Router v1, Axios, react-i18next, Tailwind CSS 3
**Storage**: PostgreSQL 15+ (3 new tables: `apps`, `categories`, `unsplash_saved_images`); Redis 7+ (response caching, 3–10 min TTLs)
**Testing**: TypeScript compilation (`tsc --noEmit`); manual E2E via quickstart.md scenarios
**Target Platform**: Web dashboard (desktop-first, same as existing features)
**Performance Goals**: Trending grid loads in <3s; search results in <2s; pagination <1s
**Constraints**: Unsplash demo tier: 50 req/hour → Redis caching mandatory; perPage max 30
**Scale/Scope**: Single admin user base; ~6 new backend endpoints; ~10 new frontend components; 1 new page

---

## Constitution Check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Clean Layered Architecture | ✅ PASS | New `unsplash` module follows Routes→Controller→Service pattern; `apps` module added for App/Category reads; frontend under `src/features/unsplash-browser/` |
| II. Type-Safety | ✅ PASS | All Unsplash API responses typed via `unsplash-js` TypeScript types; Zod schemas for all request validation; `z.infer<>` for derived types |
| III. Security by Default | ✅ PASS | API key stays on backend only (FR-013); all endpoints behind `verifyToken` middleware; rate limiting via existing Redis-backed plugin |
| IV. Observability & Error Handling | ✅ PASS | Unsplash 403 mapped to AppError with `UNSPLASH_RATE_LIMITED` code; all errors through centralized `errorHandler`; no raw stack traces to client |
| V. Localization-First | ✅ PASS | All UI strings under `aiGenerate` → new `unsplash` namespace in `locales/{en,ar}/common.json`; RTL compatible layout |

**No violations. Complexity Tracking table not required.**

---

## Project Structure

### Documentation (this feature)

```text
specs/005-unsplash-browser/
├── plan.md              ← this file
├── research.md          ← Phase 0 output
├── data-model.md        ← Phase 1 output
├── quickstart.md        ← Phase 1 output
├── contracts/
│   └── api.md           ← Phase 1 output
└── tasks.md             ← Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
backend/
├── prisma/
│   └── schema.prisma                          ← ADD: App, Category, UnsplashSavedImage models
├── src/
│   ├── modules/
│   │   ├── unsplash/                          ← NEW MODULE
│   │   │   ├── unsplash.routes.ts
│   │   │   ├── unsplash.controller.ts
│   │   │   ├── unsplash.service.ts
│   │   │   ├── unsplash.schema.ts
│   │   │   └── unsplash.types.ts
│   │   └── apps/                              ← NEW MODULE (minimal, read-only)
│   │       ├── apps.routes.ts
│   │       ├── apps.controller.ts
│   │       └── apps.service.ts
│   ├── server.ts                              ← ADD: register unsplash + apps routes
│   └── shared/
│       └── config/
│           └── env.ts                         ← ADD: UNSPLASH_ACCESS_KEY field

frontend/
├── src/
│   ├── features/
│   │   └── unsplash-browser/                  ← NEW FEATURE
│   │       ├── api/
│   │       │   └── unsplashApi.ts
│   │       ├── components/
│   │       │   ├── SearchBar.tsx
│   │       │   ├── ImageGrid.tsx
│   │       │   ├── ImageCard.tsx
│   │       │   ├── ImageDetailModal.tsx
│   │       │   ├── CollectionGrid.tsx
│   │       │   ├── CollectionCard.tsx
│   │       │   ├── SaveToAppModal.tsx
│   │       │   └── PaginationControls.tsx
│   │       └── hooks/
│   │           ├── useUnsplashTrending.ts
│   │           ├── useUnsplashSearch.ts
│   │           ├── useUnsplashCollections.ts
│   │           ├── useCollectionPhotos.ts
│   │           └── useSaveImage.ts
│   ├── pages/
│   │   └── UnsplashBrowserPage.tsx            ← NEW PAGE
│   ├── router/
│   │   └── index.tsx                          ← ADD: /dashboard/unsplash route
│   ├── layouts/
│   │   └── DashboardLayout.tsx                ← ADD: sidebar nav item
│   └── shared/
│       └── i18n/
│           └── locales/
│               ├── en/common.json             ← ADD: unsplash namespace strings
│               └── ar/common.json             ← ADD: Arabic translations
```

**Structure Decision**: Web application (Option 2) — monorepo with `backend/` and `frontend/` matching the existing project layout. New `unsplash` and `apps` modules added under `backend/src/modules/`. New `unsplash-browser` feature added under `frontend/src/features/`.

---

## Architecture Decisions

### Backend

1. **`unsplash-js` SDK**: `createApi({ accessKey, fetch })` initialized once in `unsplash.service.ts`. All Unsplash API calls go through this singleton.
2. **Redis Caching**: All read-only Unsplash endpoints cache responses in Redis:
   - Trending: `unsplash:trending:page:{n}` → 5 min TTL
   - Search: `unsplash:search:{q}:page:{n}` → 3 min TTL
   - Collections: `unsplash:collections:page:{n}` → 10 min TTL
   - Collection photos: `unsplash:collection:{id}:page:{n}` → 5 min TTL
3. **Download trigger**: `POST /unsplash/photos/:id/trigger-download` calls `unsplash.photos.trackDownload()` fire-and-forget, returns the full-res download URL to the frontend.
4. **Apps module**: Minimal read-only module. `GET /api/v1/apps` returns all apps + their categories for the Save to App modal. Full CRUD deferred to a future spec.
5. **Error mapping**: Unsplash 403/rate-limit → `AppError(429, 'UNSPLASH_RATE_LIMITED')`.

### Frontend

1. **Page layout**: `UnsplashBrowserPage` has three view states managed by React state:
   - `default`: trending grid (top) + collections grid (below)
   - `search`: search results grid replaces both
   - `collection-detail`: selected collection's photos grid
2. **`SearchBar`**: Controlled input with debounce (300ms). On submit, switches to `search` state and calls `useUnsplashSearch`. On clear, reverts to `default` state.
3. **`ImageDetailModal`**: Opens on image card click. Shows full details + Download + Save to App buttons.
4. **`SaveToAppModal`**: Two-step selection: pick App → pick Category → confirm.
5. **TanStack Query**: All fetches via custom hooks; `keepPreviousData: true` for smooth pagination.

---

## New Environment Variable

| Variable | Description | Where to add |
|----------|-------------|--------------|
| `UNSPLASH_ACCESS_KEY` | Unsplash API Access Key | `backend/.env` + `backend/.env.example` + `backend/src/shared/config/env.ts` |

---

## Key Implementation Notes

- `unsplash-js` requires a Node.js-compatible `fetch`. Use `node-fetch` v2 (already a transitive dep) or Node 18+ native fetch.
- The `downloadLocation` field comes from `photo.links.download_location` in the Unsplash API response — this must be passed through to the frontend and sent back in the trigger call.
- The `apps` module is intentionally minimal: no create/update/delete in this spec. It only exposes `GET /api/v1/apps` returning all apps + categories.
- Pagination: use `page` (1-based) and `perPage` throughout; match Unsplash API conventions.
- Attribution: every `ImageCard` must render `Photo by {photographerName} on Unsplash` as a clickable link opening in a new tab.
- All new i18n keys go under the `unsplash` top-level namespace in `common.json`.
