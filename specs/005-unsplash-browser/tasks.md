# Tasks: Unsplash Image Browser

**Input**: Design documents from `/specs/005-unsplash-browser/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/api.md ✅, quickstart.md ✅

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story this task belongs to (US1–US4)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install dependencies, scaffold module directories, update environment config.

- [ ] T001 Install `unsplash-js` npm package in `backend/` (`npm install unsplash-js`)
- [ ] T002 [P] Add `UNSPLASH_ACCESS_KEY` to `backend/.env.example` and `backend/src/shared/config/env.ts` Zod schema (optional string, default `''`)
- [ ] T003 [P] Create backend module directories: `backend/src/modules/unsplash/` and `backend/src/modules/apps/`
- [ ] T004 [P] Create frontend feature directory: `frontend/src/features/unsplash-browser/` with sub-folders `api/`, `components/`, `hooks/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database schema, Prisma migration, shared types, Zod schemas, and Unsplash service initialization — must complete before any user story.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T005 Add `App`, `Category`, and `UnsplashSavedImage` Prisma models to `backend/prisma/schema.prisma` (per data-model.md); add `unsplashSavedImages` relation to existing `User` model
- [ ] T006 Create and apply Prisma migration `add_unsplash_browser_models` (`npx prisma migrate dev --name add_unsplash_browser_models` in `backend/`)
- [ ] T007 Run `npx prisma generate` in `backend/` to regenerate Prisma client after migration
- [ ] T008 [P] Create `backend/src/modules/unsplash/unsplash.types.ts` with `UnsplashPhoto`, `UnsplashCollection`, `PaginatedPhotosResult`, `PaginatedCollectionsResult` TypeScript interfaces (from contracts/api.md shapes)
- [ ] T009 [P] Create `backend/src/modules/unsplash/unsplash.schema.ts` with Zod schemas: `PaginationSchema`, `SearchQuerySchema`, `TriggerDownloadSchema`, `SaveImageSchema` (from contracts/api.md)
- [ ] T010 Create `backend/src/modules/unsplash/unsplash.service.ts` — initialize `unsplash-js` client using `env.UNSPLASH_ACCESS_KEY`; implement Redis cache helpers `getCached(key)` and `setCached(key, data, ttlSeconds)`; stub all service methods (`getTrending`, `searchPhotos`, `getCollections`, `getCollectionPhotos`, `triggerDownload`, `saveImage`)
- [ ] T011 [P] Create `frontend/src/features/unsplash-browser/api/unsplashApi.ts` — define `UnsplashPhoto`, `UnsplashCollection`, `SavedImagePayload` TypeScript interfaces matching backend response shapes; export `unsplashApi` object with typed axios wrapper functions for all 6 endpoints

**Checkpoint**: Migration applied, Prisma client generated, service stubs and types in place — user story phases can begin.

---

## Phase 3: User Story 1 — Browse Trending Images (Priority: P1) 🎯 MVP

**Goal**: User visits Unsplash Browser page and sees a paginated grid of trending photos with photographer credits. No search required.

**Independent Test**: Navigate to `/dashboard/unsplash`; verify 20 trending photos load in <3s; navigate to page 2; verify cards show thumbnail + photographer name. Matches quickstart Scenario 1.

### Implementation

- [ ] T012 [US1] Implement `getTrending(page, perPage)` in `backend/src/modules/unsplash/unsplash.service.ts` — call `unsplash.photos.list({ orderBy: 'popular', page, perPage })`; cache result in Redis under `unsplash:trending:page:{n}` with 5-min TTL; map response to `UnsplashPhoto[]`; throw `AppError(429, 'UNSPLASH_RATE_LIMITED')` on Unsplash 403
- [ ] T013 [US1] Create `backend/src/modules/unsplash/unsplash.controller.ts` — implement `getTrending` handler: parse `PaginationSchema` from query, call service, return envelope `{ success, data: { photos, page, perPage }, message }`
- [ ] T014 [US1] Create `backend/src/modules/unsplash/unsplash.routes.ts` — register `GET /trending` with `verifyToken` preHandler pointing to `aiController.getTrending`
- [ ] T015 [US1] Register unsplash routes in `backend/src/server.ts` — add `import { unsplashRoutes }` and `app.register(unsplashRoutes, { prefix: '/api/v1/unsplash' })`
- [ ] T016 [P] [US1] Create `frontend/src/features/unsplash-browser/hooks/useUnsplashTrending.ts` — TanStack Query hook calling `GET /api/v1/unsplash/trending`; accepts `page` param; `keepPreviousData: true`; staleTime 5 min
- [ ] T017 [P] [US1] Create `frontend/src/features/unsplash-browser/components/ImageCard.tsx` — displays photo thumbnail (`urls.regular`), photographer name as link to `photographerUrl` (opens `target="_blank" rel="noopener noreferrer"`), "Photo by X on Unsplash" attribution; accepts `photo: UnsplashPhoto` + `onClick` prop
- [ ] T018 [P] [US1] Create `frontend/src/features/unsplash-browser/components/PaginationControls.tsx` — prev/next buttons + current page indicator; accepts `page`, `totalPages?`, `onPageChange`; disables prev on page 1
- [ ] T019 [US1] Create `frontend/src/features/unsplash-browser/components/ImageGrid.tsx` — responsive grid (3–4 cols); renders `ImageCard` list + `PaginationControls`; shows skeleton cards while loading; shows error state with retry button on fetch error
- [ ] T020 [US1] Create `frontend/src/pages/UnsplashBrowserPage.tsx` — page-level state: `view: 'default' | 'search' | 'collection-detail'`, `page: number`; render `ImageGrid` with `useUnsplashTrending` data in `default` view; page title via i18n
- [ ] T021 [US1] Add `/dashboard/unsplash` route in `frontend/src/router/index.tsx` — lazy-import `UnsplashBrowserPage`, add under dashboard layout route
- [ ] T022 [US1] Add "Unsplash" sidebar nav item in `frontend/src/layouts/DashboardLayout.tsx` with appropriate icon (e.g., `Image` from lucide-react) and i18n label
- [ ] T023 [P] [US1] Add English i18n strings for unsplash feature in `frontend/src/shared/i18n/locales/en/common.json` under `"unsplash"` key: `pageTitle`, `trending.title`, `loading`, `error`, `retry`, `photographer`, `photoBy`, `onUnsplash`
- [ ] T024 [P] [US1] Add Arabic i18n translations in `frontend/src/shared/i18n/locales/ar/common.json` under `"unsplash"` key matching all keys from T023

**Checkpoint**: `/dashboard/unsplash` loads trending photos grid with pagination. US1 fully functional.

---

## Phase 4: User Story 2 — Search Images (Priority: P2)

**Goal**: User types a keyword in the search bar and sees paginated matching results. Clearing search restores the default view.

**Independent Test**: Type "mountains" → verify search results grid appears with total count; navigate pages; clear search → trending view restores. Matches quickstart Scenario 2.

### Implementation

- [ ] T025 [US2] Implement `searchPhotos(query, page, perPage)` in `backend/src/modules/unsplash/unsplash.service.ts` — call `unsplash.search.getPhotos({ query, page, perPage })`; cache under `unsplash:search:{query}:page:{n}` with 3-min TTL; map to `PaginatedPhotosResult` with `total` and `totalPages`
- [ ] T026 [US2] Add `searchPhotos` handler to `backend/src/modules/unsplash/unsplash.controller.ts` — parse `SearchQuerySchema` from query params; return envelope with `{ photos, total, totalPages, page, perPage }`; return 400 if `q` is missing
- [ ] T027 [US2] Add `GET /search` route to `backend/src/modules/unsplash/unsplash.routes.ts` with `verifyToken`
- [ ] T028 [P] [US2] Create `frontend/src/features/unsplash-browser/hooks/useUnsplashSearch.ts` — TanStack Query hook; accepts `query: string` and `page: number`; only enabled when `query.length > 0`; `keepPreviousData: true`; staleTime 3 min
- [ ] T029 [US2] Create `frontend/src/features/unsplash-browser/components/SearchBar.tsx` — controlled input with 300ms debounce; shows clear (×) button when non-empty; triggers `onSearch(value)` on Enter or debounce; triggers `onClear()` when cleared; i18n placeholder
- [ ] T030 [US2] Integrate `SearchBar` into `frontend/src/pages/UnsplashBrowserPage.tsx` — on `onSearch`: set `view='search'`, reset `page=1`, set `query` state; on `onClear`: set `view='default'`, reset `page=1`; show `useUnsplashSearch` data when `view='search'`; show total count label (e.g., "1,482 results") above search results grid; show empty state when `total === 0`
- [ ] T031 [P] [US2] Add English i18n strings in `frontend/src/shared/i18n/locales/en/common.json` under `"unsplash"`: `search.placeholder`, `search.results`, `search.noResults`, `search.noResultsHint`
- [ ] T032 [P] [US2] Add Arabic i18n translations in `frontend/src/shared/i18n/locales/ar/common.json` for all keys from T031

**Checkpoint**: Search works end-to-end. US1 + US2 both functional independently.

---

## Phase 5: User Story 3 — Download or Save an Image (Priority: P3)

**Goal**: User clicks an image to open a detail panel, then either downloads the full-resolution image (with ToS-compliant trigger) or saves it to a chosen app/category in the DB.

**Independent Test**: Click any image → detail panel opens; download → browser receives full-res file; save to app → success toast; confirm DB row exists in `unsplash_saved_images`. Matches quickstart Scenarios 3, 4, 6.

### Implementation

- [ ] T033 [US3] Implement `triggerDownload(downloadLocation)` in `backend/src/modules/unsplash/unsplash.service.ts` — call `unsplash.photos.trackDownload({ downloadLocation })`; return the download URL from Unsplash response
- [ ] T034 [US3] Implement `saveImage(payload, userId)` in `backend/src/modules/unsplash/unsplash.service.ts` — validate `categoryId` exists via Prisma; create `UnsplashSavedImage` record; return created record
- [ ] T035 [US3] Implement `getAllApps()` in `backend/src/modules/apps/apps.service.ts` — query all `App` records with their `categories` via Prisma include; return structured list
- [ ] T036 [US3] Add `triggerDownload` and `saveImage` handlers to `backend/src/modules/unsplash/unsplash.controller.ts` — `triggerDownload`: parse `TriggerDownloadSchema` body, call service, return download URL; `saveImage`: parse `SaveImageSchema` body, extract `userId` from `request.user`, call service, return 201
- [ ] T037 [US3] Create `backend/src/modules/apps/apps.controller.ts` — `getApps` handler: call service, return apps + categories envelope
- [ ] T038 [US3] Add `POST /photos/:id/trigger-download` and `POST /save` routes to `backend/src/modules/unsplash/unsplash.routes.ts` with `verifyToken`
- [ ] T039 [US3] Create `backend/src/modules/apps/apps.routes.ts` and `backend/src/modules/apps/apps.service.ts` — `GET /` returns all apps with categories; register in `backend/src/server.ts` at prefix `/api/v1/apps`
- [ ] T040 [P] [US3] Create `frontend/src/features/unsplash-browser/hooks/useSaveImage.ts` — TanStack mutation hook for `POST /api/v1/unsplash/save`; on success: show success toast, invalidate any saved-images queries
- [ ] T041 [P] [US3] Create `frontend/src/features/unsplash-browser/components/ImageDetailModal.tsx` — opens on `ImageCard` click; shows full image (`urls.full`), description, dimensions (WxH), likes count, photographer credit link; "Download" button calls `POST /photos/:id/trigger-download` then triggers browser download via `<a href download>`; "Save to App" button opens `SaveToAppModal`; close (×) button; i18n labels
- [ ] T042 [US3] Create `frontend/src/features/unsplash-browser/components/SaveToAppModal.tsx` — fetches `GET /api/v1/apps` using TanStack Query; step 1: select App from list; step 2: select Category from selected app's categories; confirm button calls `useSaveImage` mutation; shows empty state if no apps exist ("Create an app and category first"); loading skeleton; i18n labels
- [ ] T043 [US3] Wire `ImageDetailModal` into `frontend/src/pages/UnsplashBrowserPage.tsx` — add `selectedPhoto: UnsplashPhoto | null` state; pass `onClick` to `ImageCard` in `ImageGrid`; render `ImageDetailModal` when `selectedPhoto` is set
- [ ] T044 [P] [US3] Add English i18n strings in `frontend/src/shared/i18n/locales/en/common.json` under `"unsplash"`: `detail.download`, `detail.saveToApp`, `detail.likes`, `detail.dimensions`, `detail.close`, `save.title`, `save.selectApp`, `save.selectCategory`, `save.confirm`, `save.success`, `save.noApps`, `save.noAppsHint`
- [ ] T045 [P] [US3] Add Arabic i18n translations in `frontend/src/shared/i18n/locales/ar/common.json` for all keys from T044

**Checkpoint**: Image detail panel, download, and save-to-app all functional. US1 + US2 + US3 independently verifiable.

---

## Phase 6: User Story 4 — Browse Collections (Priority: P4)

**Goal**: When no search is active, user sees curated Unsplash collections below trending images. Clicking a collection shows its photos in a paginated grid with a back button.

**Independent Test**: No search active → collections grid shows with cover image + title + photo count; click a collection → photos grid loads; back button returns to collections. Matches quickstart Scenario 5.

### Implementation

- [ ] T046 [US4] Implement `getCollections(page, perPage)` in `backend/src/modules/unsplash/unsplash.service.ts` — call `unsplash.collections.list({ page, perPage })`; cache under `unsplash:collections:page:{n}` with 10-min TTL; map to `UnsplashCollection[]`
- [ ] T047 [US4] Implement `getCollectionPhotos(collectionId, page, perPage)` in `backend/src/modules/unsplash/unsplash.service.ts` — call `unsplash.collections.getPhotos({ collectionId, page, perPage })`; cache under `unsplash:collection:{id}:page:{n}` with 5-min TTL; return `UnsplashPhoto[]`
- [ ] T048 [US4] Add `getCollections` and `getCollectionPhotos` handlers to `backend/src/modules/unsplash/unsplash.controller.ts` — parse `PaginationSchema`; return envelope with collections list or photos list respectively; map 404 from Unsplash to `AppError(404, 'COLLECTION_NOT_FOUND')`
- [ ] T049 [US4] Add `GET /collections` and `GET /collections/:id/photos` routes to `backend/src/modules/unsplash/unsplash.routes.ts` with `verifyToken`
- [ ] T050 [P] [US4] Create `frontend/src/features/unsplash-browser/hooks/useUnsplashCollections.ts` — TanStack Query hook for `GET /api/v1/unsplash/collections`; staleTime 10 min; `keepPreviousData: true`
- [ ] T051 [P] [US4] Create `frontend/src/features/unsplash-browser/hooks/useCollectionPhotos.ts` — TanStack Query hook for `GET /api/v1/unsplash/collections/:id/photos`; accepts `collectionId` and `page`; enabled only when `collectionId` is set; staleTime 5 min
- [ ] T052 [P] [US4] Create `frontend/src/features/unsplash-browser/components/CollectionCard.tsx` — shows cover image, collection title, photo count badge (e.g., "234 photos"); `onClick` prop; i18n photo count label
- [ ] T053 [US4] Create `frontend/src/features/unsplash-browser/components/CollectionGrid.tsx` — responsive grid of `CollectionCard` items + `PaginationControls`; loading skeleton; error state with retry; empty state if 0 collections
- [ ] T054 [US4] Integrate collections and collection-detail view into `frontend/src/pages/UnsplashBrowserPage.tsx`:
  - In `default` view: render trending `ImageGrid` (top section) + `CollectionGrid` (bottom section with its own pagination state)
  - On `CollectionCard` click: set `view='collection-detail'`, `selectedCollectionId`, reset collection page to 1; show `ImageGrid` with `useCollectionPhotos` data + back breadcrumb button
  - Back button: set `view='default'`, clear `selectedCollectionId`
- [ ] T055 [P] [US4] Add English i18n strings in `frontend/src/shared/i18n/locales/en/common.json` under `"unsplash"`: `collections.title`, `collections.photoCount`, `collections.back`, `collections.empty`, `collections.loading`
- [ ] T056 [P] [US4] Add Arabic i18n translations in `frontend/src/shared/i18n/locales/ar/common.json` for all keys from T055

**Checkpoint**: All 4 user stories fully functional and independently testable.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Error boundary hardening, rate-limit UX, attribution compliance verification, i18n RTL check.

- [ ] T057 Verify all Unsplash API error cases in `backend/src/modules/unsplash/unsplash.service.ts`: Unsplash 403 → `AppError(429, 'UNSPLASH_RATE_LIMITED')`; network timeout → `AppError(502, 'UNSPLASH_UNAVAILABLE')`; invalid collection ID → `AppError(404, 'COLLECTION_NOT_FOUND')`
- [ ] T058 [P] Add rate-limit toast in frontend — in `frontend/src/features/unsplash-browser/api/unsplashApi.ts` Axios error interceptor, detect `UNSPLASH_RATE_LIMITED` code and show i18n toast: `unsplash.errors.rateLimited`; add to both locale files
- [ ] T059 [P] Verify photographer attribution on every `ImageCard` — confirm "Photo by {name} on Unsplash" link is present, opens `target="_blank"`, uses `photographerUrl`; check against FR-012 and SC-005
- [ ] T060 [P] RTL layout verification — switch UI to Arabic; verify `UnsplashBrowserPage`, `SearchBar`, `ImageGrid`, `ImageDetailModal`, `SaveToAppModal`, `CollectionGrid` all render correctly in RTL; fix any `left/right` margin/padding issues
- [ ] T061 Run all quickstart.md scenarios manually (Scenarios 1–7) and confirm each passes; note any failures for follow-up
- [ ] T062 [P] Verify `tsc --noEmit` passes in both `backend/` and `frontend/` with no TypeScript errors

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately; T002, T003, T004 run in parallel
- **Phase 2 (Foundational)**: Depends on Phase 1 — T005 → T006 → T007 must be sequential (migration chain); T008, T009, T011 depend on T007; T010 after T008+T009
- **Phase 3 (US1)**: Depends on Phase 2 complete — blocks all story phases
- **Phase 4 (US2)**: Depends on Phase 2 + T015 (routes registered) — can run in parallel with US3/US4
- **Phase 5 (US3)**: Depends on Phase 2 + T015 + T022 (sidebar nav)
- **Phase 6 (US4)**: Depends on Phase 2 + T015 + T019 (ImageGrid reused)
- **Phase 7 (Polish)**: Depends on all story phases complete

### User Story Dependencies

- **US1 (P1)**: Only depends on Phase 2 — implement first, delivers standalone browse MVP
- **US2 (P2)**: Depends on US1 complete (reuses `ImageGrid`, `PaginationControls`, page state)
- **US3 (P3)**: Depends on US1 complete (reuses `ImageCard` onClick, page state); independent of US2
- **US4 (P4)**: Depends on US1 complete (reuses `ImageGrid`, `PaginationControls`); independent of US2/US3

### Parallel Opportunities Within US1

```
T016 useUnsplashTrending   ──┐
T017 ImageCard             ──┤→ T019 ImageGrid → T020 UnsplashBrowserPage
T018 PaginationControls    ──┘
T023 i18n EN               ──┐
T024 i18n AR               ──┘ (parallel with all above)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T004)
2. Complete Phase 2: Foundational (T005–T011) — **CRITICAL, blocks everything**
3. Complete Phase 3: US1 (T012–T024)
4. **STOP and VALIDATE**: Run quickstart Scenario 1 — trending grid loads
5. Demo: `/dashboard/unsplash` shows trending photos

### Incremental Delivery

1. Setup + Foundational → backend module skeleton ready
2. Add US1 → Trending browse MVP — **demo ready**
3. Add US2 → Search added — **search demo ready**
4. Add US3 → Download + Save to App — **full value delivered**
5. Add US4 → Collections browse — **complete feature**
6. Polish → Production ready

---

## Notes

- T005–T007 MUST run sequentially (Prisma schema → migrate → generate)
- Stop Fastify dev server before running `npx prisma generate` (EPERM on Windows)
- `downloadLocation` comes from `photo.links.download_location` in Unsplash API response — must be passed through from backend to frontend in all photo objects
- All `ImageCard` components MUST show attribution regardless of view (trending / search / collection)
- The `apps` module is intentionally read-only in this spec — no create/update/delete
- Seed test data (App + Category) before testing US3 Save to App flow — see quickstart.md Seed Data section
