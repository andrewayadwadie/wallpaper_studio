# Tasks: Unsplash Topic Browser

**Input**: Design documents from `/specs/006-unsplash-topic-browser/`
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, contracts/ ✓, quickstart.md ✓

**Tests**: Not requested — no test tasks included.

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on each other)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Exact file paths included in all descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install dependencies, create directory scaffolding, and configure environment.

- [x] T001 Install `unsplash-js` dependency in `backend/` — run `npm install unsplash-js`
- [x] T002 [P] Create backend module directory `backend/src/modules/unsplash/` (if not present from SPEC 005)
- [x] T003 [P] Create backend module directory `backend/src/modules/content/`
- [x] T004 [P] Create frontend feature directory tree `frontend/src/features/unsplash-topic-browser/{api,components,hooks}/`
- [x] T005 Verify `UNSPLASH_ACCESS_KEY` is present in `backend/.env` (add placeholder if absent)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database schema, shared types, and Zod schemas that ALL user stories depend on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T006 Add `App` and `Category` Prisma models to `backend/prisma/schema.prisma` (skip if already present from SPEC 005) per `data-model.md`
- [x] T007 Add `ImageAssignment` Prisma model to `backend/prisma/schema.prisma` with `@@unique([unsplashId, categoryId])`, `@@index([categoryId])`, `@@index([isTopRated])`, `@@index([assignedAt(sort: Desc)])` per `data-model.md`
- [x] T008 Add `imageAssignments ImageAssignment[]` relation to `User` model in `backend/prisma/schema.prisma`
- [x] T009 Run `npx prisma migrate dev --name add_image_assignments` from `backend/` to apply schema changes
- [x] T010 Run `npx prisma generate` from `backend/` to regenerate the Prisma client
- [x] T011 [P] Create shared types file `backend/src/modules/unsplash/unsplash.types.ts` with `UnsplashTopic` and `UnsplashPhoto` interfaces per `data-model.md`
- [x] T012 [P] Create Zod validation schemas file `backend/src/modules/unsplash/unsplash.schema.ts` with `PhotosByTopicSchema`, `SearchPhotosSchema`, and `TriggerDownloadSchema` per `contracts/api.md`
- [x] T013 [P] Create Zod validation schemas file `backend/src/modules/content/content.schema.ts` with `AssignImageSchema` per `contracts/api.md`
- [x] T014 Initialize `unsplash-js` API client in `backend/src/modules/unsplash/unsplash.service.ts` (create/extend) — instantiate `createApi({ accessKey, fetch })` and export the client

**Checkpoint**: Migration applied, Prisma client regenerated, all shared types and schemas exist — user story implementation can now begin.

---

## Phase 3: User Story 1 — Browse Images by Category (Priority: P1) 🎯 MVP

**Goal**: Category chips load from Unsplash Topics API; clicking a chip fills the photo grid; skeleton loading cards appear during fetches; "Load More" appends next pages.

**Independent Test**: Navigate to `/dashboard/unsplash`; verify category chips appear and are horizontally scrollable; click "Nature"; verify skeleton cards appear then a photo grid loads; click "Load More"; verify photos append without clearing the grid.

### Backend — US1

- [x] T015 [P] [US1] Implement `getTopics()` in `backend/src/modules/unsplash/unsplash.service.ts` — call Unsplash `topics.list()`, cache result in Redis at key `unsplash:topics` with 1-hour TTL
- [x] T016 [P] [US1] Implement `getPhotosByTopic()` in `backend/src/modules/unsplash/unsplash.service.ts` — call `topics.getPhotos({ topicIdOrSlug, page, perPage })`, cache at `unsplash:topic:{id}:page:{n}` with 5-min TTL; map response to `UnsplashPhoto[]` shape including `downloadLocation` from `links.download_location`
- [x] T017 [US1] Implement `getCategories` and `getPhotosByTopic` controller methods in `backend/src/modules/unsplash/unsplash.controller.ts` — call service methods, return standard API envelope `{ success, data, message }`; map Unsplash 403/rate-limit → `AppError(429, 'UNSPLASH_RATE_LIMITED')`
- [x] T018 [US1] Create route handlers in `backend/src/modules/unsplash/unsplash.routes.ts` — register `GET /categories` (no query params) and `GET /photos` (validate with `PhotosByTopicSchema`) behind `verifyToken` middleware
- [x] T019 [US1] Register unsplash routes in `backend/src/server.ts` at prefix `/api/v1/unsplash` (skip if already registered from SPEC 005)

### Frontend — US1

- [x] T020 [P] [US1] Create API client `frontend/src/features/unsplash-topic-browser/api/unsplashTopicApi.ts` — export `fetchTopics()` and `fetchPhotosByTopic(category, page, perPage)` calling the backend endpoints via the shared Axios instance
- [x] T021 [P] [US1] Create hook `frontend/src/features/unsplash-topic-browser/hooks/useUnsplashTopics.ts` — use TanStack Query to fetch topics from `/api/v1/unsplash/categories`; auto-select first topic on mount
- [x] T022 [P] [US1] Create hook `frontend/src/features/unsplash-topic-browser/hooks/usePhotosByTopic.ts` — use TanStack Query to fetch pages from `/api/v1/unsplash/photos`; accumulate results across pages; expose `photos`, `fetchNextPage`, `hasMore`, `isLoading`
- [x] T023 [P] [US1] Create `frontend/src/features/unsplash-topic-browser/components/SkeletonCard.tsx` — renders a grey animated placeholder card matching `PhotoCard` dimensions using Tailwind CSS
- [x] T024 [P] [US1] Create `frontend/src/features/unsplash-topic-browser/components/PhotoCard.tsx` — displays photo thumbnail, photographer name, and download count; accepts an `onClick` prop; always shows photographer name (FR-013)
- [x] T025 [US1] Create `frontend/src/features/unsplash-topic-browser/components/CategoryChips.tsx` — renders horizontally scrollable chip row from topics list; highlights the active chip; accepts `selectedTopicId` and `onSelect` props
- [x] T026 [US1] Create `frontend/src/features/unsplash-topic-browser/components/PhotoGrid.tsx` — renders a responsive grid of `PhotoCard` items; shows `SkeletonCard` items while loading; renders empty state when `photos` is empty; shows "Load More" button when `hasMore` is true
- [x] T027 [US1] Create page `frontend/src/pages/UnsplashTopicBrowserPage.tsx` — composes `CategoryChips`, `PhotoGrid`; manages page state (`mode: 'topic' | 'search'`, `selectedTopicId`, `page`); wires `useUnsplashTopics` and `usePhotosByTopic`
- [x] T028 [US1] Add route `/dashboard/unsplash` to `frontend/src/router/index.tsx` — lazy-import `UnsplashTopicBrowserPage`
- [x] T029 [US1] Add "Unsplash Browser" sidebar navigation item to `frontend/src/layouts/DashboardLayout.tsx` — localized label using i18n key `unsplash.nav`
- [x] T030 [P] [US1] Add English i18n strings under `unsplash` namespace to `frontend/src/shared/i18n/locales/en/common.json` — keys: `nav`, `loadMore`, `noResults`, `loading`, `photographer` (initial set for US1)

**Checkpoint**: US1 fully functional — category chips load, grid populates, skeleton loading works, Load More appends pages.

---

## Phase 4: User Story 2 — Search Images by Keyword (Priority: P2)

**Goal**: Debounced search bar replaces category view with search results; clearing restores category view; empty state shown when no results.

**Independent Test**: Type "sunset" in the search bar; verify after 300ms the grid updates with search results and no category chip is selected; clear the search; verify the last-selected category grid is restored; type a nonsense query; verify the empty state message is displayed.

### Backend — US2

- [x] T031 [US2] Implement `searchPhotos()` in `backend/src/modules/unsplash/unsplash.service.ts` — call `search.getPhotos({ query, page, perPage })`, cache at `unsplash:search:{query}:page:{n}` with 3-min TTL; return `{ photos, total, totalPages, page, perPage }`
- [x] T032 [US2] Add `searchPhotos` controller method to `backend/src/modules/unsplash/unsplash.controller.ts`
- [x] T033 [US2] Register `GET /search` route in `backend/src/modules/unsplash/unsplash.routes.ts` — validate query params with `SearchPhotosSchema`, behind `verifyToken`

### Frontend — US2

- [x] T034 [P] [US2] Add `searchPhotos(query, page, perPage)` to `frontend/src/features/unsplash-topic-browser/api/unsplashTopicApi.ts`
- [x] T035 [P] [US2] Create hook `frontend/src/features/unsplash-topic-browser/hooks/useUnsplashSearch.ts` — use TanStack Query; accumulate results across pages; expose `photos`, `total`, `totalPages`, `fetchNextPage`, `hasMore`, `isLoading`
- [x] T036 [P] [US2] Create `frontend/src/features/unsplash-topic-browser/components/SearchBar.tsx` — controlled input with 300ms debounce; emits `onSearch(query)` when value changes; emits `onClear()` when cleared
- [x] T037 [US2] Integrate `SearchBar` into `UnsplashTopicBrowserPage.tsx` — on `onSearch`: set `mode='search'`, reset `page` to 1, deselect active chip; on `onClear`: set `mode='topic'`, restore last `selectedTopicId`; switch `PhotoGrid` between `usePhotosByTopic` and `useUnsplashSearch` data based on `mode`
- [x] T038 [P] [US2] Add i18n keys for search to `frontend/src/shared/i18n/locales/en/common.json` — keys: `searchPlaceholder`, `searchEmpty`, `searchEmptyHint`

**Checkpoint**: US1 + US2 both functional — category browsing and keyword search work independently.

---

## Phase 5: User Story 3 — View Image Details (Priority: P3)

**Goal**: Clicking a photo card opens a detail modal with full-size image, photographer credit (linked), download count, and two action buttons.

**Independent Test**: Click any image card; verify detail modal opens with full-size image, photographer name as a clickable link opening in new tab, download count, "Add to App" button, and "Download to Device" button.

### Backend — US3

- [x] T039 [US3] Implement `getPhoto(id)` in `backend/src/modules/unsplash/unsplash.service.ts` — call `photos.get({ photoId })`, cache at `unsplash:photo:{id}` with 5-min TTL; map to `UnsplashPhoto` shape; throw `AppError(404, 'PHOTO_NOT_FOUND')` if Unsplash returns 404
- [x] T040 [US3] Add `getPhoto` controller method to `backend/src/modules/unsplash/unsplash.controller.ts`
- [x] T041 [US3] Register `GET /photo/:id` route in `backend/src/modules/unsplash/unsplash.routes.ts` behind `verifyToken`

### Frontend — US3

- [x] T042 [P] [US3] Add `fetchPhoto(id)` to `frontend/src/features/unsplash-topic-browser/api/unsplashTopicApi.ts`
- [x] T043 [P] [US3] Create hook `frontend/src/features/unsplash-topic-browser/hooks/usePhotoDetail.ts` — use TanStack Query with `enabled: !!photoId`; expose `photo`, `isLoading`, `isError`
- [x] T044 [US3] Create `frontend/src/features/unsplash-topic-browser/components/PhotoDetailModal.tsx` — renders full-size photo (with loading spinner while fetching), photographer name as `<a target="_blank">` link, download count; includes "Add to App" and "Download to Device" buttons; closes on Escape or close button click; passes `photo` to `AssignToAppPanel` (stub in this phase)
- [x] T045 [US3] Wire `PhotoDetailModal` into `UnsplashTopicBrowserPage.tsx` — on `PhotoCard` click: set `selectedPhotoId`, open modal; `usePhotoDetail(selectedPhotoId)` fetches full details on open (not on card render)
- [x] T046 [P] [US3] Add i18n keys to `frontend/src/shared/i18n/locales/en/common.json` — keys: `modal.close`, `modal.addToApp`, `modal.download`, `modal.downloads`, `modal.by`

**Checkpoint**: US1 + US2 + US3 functional — detail modal opens on card click with full photo details and credits.

---

## Phase 6: User Story 4 — Assign Image to App (Priority: P4)

**Goal**: "Add to App" panel inside detail modal; app + category dropdowns; Top Rated checkbox; 409 duplicate shown inline as "Already added to this category".

**Independent Test**: Open detail modal; click "Add to App"; select an app and category; toggle "Top Rated"; click Confirm; verify success toast; verify DB record created; repeat with same image+category; verify inline "Already added to this category" message without a new DB record.

### Backend — US4

- [x] T047 [P] [US4] Verify or create `GET /api/v1/apps` endpoint in `backend/src/modules/apps/` — must return `{ apps: [{ id, name, categories: [{ id, name }] }] }` per `contracts/api.md`; register in `backend/src/server.ts` behind `verifyToken`
- [x] T048 [P] [US4] Create `backend/src/modules/content/content.service.ts` — implement `assignImage(data, userId)`: call `prisma.imageAssignment.create()`; catch Prisma `P2002` → throw `AppError(409, 'DUPLICATE_ASSIGNMENT')`; verify `categoryId` exists (throw `AppError(404, 'CATEGORY_NOT_FOUND')` if not)
- [x] T049 [US4] Create `backend/src/modules/content/content.controller.ts` — `assignImage` method calls service; returns 201 with `{ id, unsplashId, categoryId, isTopRated, assignedAt }`
- [x] T050 [US4] Create `backend/src/modules/content/content.routes.ts` — register `POST /images` behind `verifyToken`; validate body with `AssignImageSchema`
- [x] T051 [US4] Register content routes in `backend/src/server.ts` at prefix `/api/v1/content`

### Frontend — US4

- [x] T052 [P] [US4] Add `fetchApps()` to `frontend/src/features/unsplash-topic-browser/api/unsplashTopicApi.ts` — calls `GET /api/v1/apps`
- [x] T053 [P] [US4] Add `assignImage(payload)` to `frontend/src/features/unsplash-topic-browser/api/unsplashTopicApi.ts` — calls `POST /api/v1/content/images`
- [x] T054 [P] [US4] Create hook `frontend/src/features/unsplash-topic-browser/hooks/useAssignImage.ts` — use TanStack Query mutation; on success: show success toast; on 409: set `isDuplicate = true`; expose `mutate`, `isLoading`, `isDuplicate`, `error`
- [x] T055 [US4] Create `frontend/src/features/unsplash-topic-browser/components/AssignToAppPanel.tsx` — app dropdown (from `fetchApps`); category dropdown filtered by selected app; "Top Rated" checkbox; Confirm button; "No apps available" message when app list is empty; "No categories" message when app has no categories; shows inline `"Already added to this category"` message (not a toast) on `isDuplicate` without closing panel
- [x] T056 [US4] Integrate `AssignToAppPanel` into `PhotoDetailModal.tsx` — show panel when "Add to App" is clicked; pass `photo` data; on success close modal and show toast
- [x] T057 [P] [US4] Add i18n keys to `frontend/src/shared/i18n/locales/en/common.json` — keys: `assign.title`, `assign.selectApp`, `assign.selectCategory`, `assign.topRated`, `assign.confirm`, `assign.success`, `assign.duplicate`, `assign.noApps`, `assign.noCategories`

**Checkpoint**: US1–US4 functional — full assign-to-app flow works with duplicate prevention showing inline error.

---

## Phase 7: User Story 5 — Download Image to Device (Priority: P5)

**Goal**: "Download to Device" button registers the download with Unsplash (ToS) server-side and triggers a browser file download; registration failure is non-blocking.

**Independent Test**: Open detail modal; click "Download to Device"; verify browser download begins for the full-resolution image; check server logs to confirm `trackDownload` was called (failure should only appear in logs, not block the download).

### Backend — US5

- [x] T058 [US5] Implement `triggerDownload(downloadLocation)` in `backend/src/modules/unsplash/unsplash.service.ts` — call `photos.trackDownload({ downloadLocation })` fire-and-forget; catch and log errors without rethrowing; return `{ downloadUrl: string }` using the full-resolution URL from the photo object
- [x] T059 [US5] Add `triggerDownload` controller method to `backend/src/modules/unsplash/unsplash.controller.ts` — always return 200 with `{ downloadUrl }`; log registration failure if `trackDownload` throws
- [x] T060 [US5] Register `POST /download/:id` route in `backend/src/modules/unsplash/unsplash.routes.ts` — validate body with `TriggerDownloadSchema`, behind `verifyToken`

### Frontend — US5

- [x] T061 [US5] Add `triggerDownload(photoId, downloadLocation)` to `frontend/src/features/unsplash-topic-browser/api/unsplashTopicApi.ts` — calls `POST /api/v1/unsplash/download/:id` with `{ downloadLocation }`; returns `{ downloadUrl }`
- [x] T062 [US5] Wire "Download to Device" button in `PhotoDetailModal.tsx` — on click: call `triggerDownload`; on response: programmatically create `<a href="{downloadUrl}" download>` and click it to initiate browser download; show brief loading state on button while awaiting response

**Checkpoint**: All 5 user stories functional end-to-end.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: RTL support, error/empty states, Postman collection, and TypeScript validation.

- [x] T063 [P] Add Arabic translations for all `unsplash` namespace keys to `frontend/src/shared/i18n/locales/ar/common.json` (mirror all keys added in T030, T038, T046, T057)
- [x] T064 [P] Verify RTL layout in `CategoryChips.tsx` — confirm `dir="rtl"` chips scroll right-to-left using Tailwind `rtl:` variants or CSS logical properties
- [x] T065 [P] Verify RTL layout in `PhotoDetailModal.tsx` — close button, text alignment, and panel layout must flip correctly in Arabic mode (SC-008)
- [x] T066 [P] Add rate-limit error banner to `UnsplashTopicBrowserPage.tsx` — when backend returns 429 `UNSPLASH_RATE_LIMITED`, display a user-friendly banner (SC-007); reuse i18n key `unsplash.rateLimited`
- [x] T067 [P] Add "Load More" failure inline error to `PhotoGrid.tsx` — when the Load More fetch fails, show an inline retry button below the existing grid without clearing loaded photos (edge case from spec)
- [x] T068 Add 6 new request entries to `backend/postman/wallpaper-studio.json`: `GET /api/v1/unsplash/categories`, `GET /api/v1/unsplash/photos`, `GET /api/v1/unsplash/search`, `GET /api/v1/unsplash/photo/:id`, `POST /api/v1/unsplash/download/:id`, `POST /api/v1/content/images`
- [x] T069 Run TypeScript compilation check `npx tsc --noEmit` from `backend/` and resolve any type errors
- [x] T070 Run TypeScript compilation check `npx tsc --noEmit` from `frontend/` and resolve any type errors
- [ ] T071 Validate all 8 quickstart.md scenarios manually against the running app

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately; T002–T005 can all run in parallel
- **Phase 2 (Foundational)**: Depends on Phase 1 — T006–T010 must run sequentially (schema → migrate → generate); T011–T014 can run in parallel with each other after T010
- **Phase 3 (US1)**: Depends on Phase 2 — backend tasks (T015–T019) and frontend tasks (T020–T030) can proceed in parallel once Foundational is complete
- **Phase 4 (US2)**: Depends on Phase 2 — can start immediately after Foundational; integrates with US1 page but independently testable
- **Phase 5 (US3)**: Depends on Phase 2 — can start after Foundational; US1 grid must exist for card click to work (practical dependency on Phase 3)
- **Phase 6 (US4)**: Depends on Phase 2 and Phase 5 (detail modal must exist) — backend content module (T047–T051) is independent of US3 frontend
- **Phase 7 (US5)**: Depends on Phase 5 (detail modal must exist for button) — backend endpoint (T058–T060) is independent
- **Phase 8 (Polish)**: Depends on all user story phases being complete

### User Story Dependencies

| Story | Depends On | Can Parallelize With |
|-------|-----------|----------------------|
| US1 (P1) | Phase 2 complete | US2 backend, US4 backend |
| US2 (P2) | Phase 2 complete | US1, US3 backend, US4 backend |
| US3 (P3) | Phase 2 complete; US1 for card click | US2, US4 backend, US5 backend |
| US4 (P4) | Phase 2 complete; US3 for modal host | US5 backend tasks |
| US5 (P5) | Phase 2 complete; US3 for modal host | US4 backend tasks |

### Within Each User Story

- Backend service → controller → routes → server registration (sequential)
- Frontend API client → hook → component → page integration (sequential)
- Backend and frontend tasks within a story can run in parallel (different files)

### Parallel Opportunities

```bash
# Phase 2 — run in parallel after T010:
T011  unsplash.types.ts
T012  unsplash.schema.ts
T013  content.schema.ts
T014  unsplash.service.ts (client init)

# Phase 3 — backend and frontend in parallel:
T015–T019  backend unsplash module (categories + photos)
T020–T030  frontend US1 components, hooks, page, router

# Phase 6 — content backend tasks in parallel:
T047  apps endpoint (verify/create)
T048  content.service.ts
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (category chips + photo grid + Load More + skeleton loading)
4. **STOP and VALIDATE**: Run quickstart.md Scenarios 1–2
5. Demo: admin can browse Unsplash photos by category

### Incremental Delivery

1. Phase 1 + Phase 2 → Foundation ready
2. Phase 3 (US1) → MVP: category browse + Load More → Validate → Demo
3. Phase 4 (US2) → Add keyword search → Validate Scenario 3 → Demo
4. Phase 5 (US3) → Add detail modal → Validate Scenario 4 → Demo
5. Phase 6 (US4) → Add assign to app → Validate Scenarios 5–6 → Demo
6. Phase 7 (US5) → Add download → Validate Scenario 7 → Demo
7. Phase 8 → Polish: RTL, error states, Postman, TypeScript check

### Task Summary

| Phase | Tasks | Parallelizable |
|-------|-------|---------------|
| Phase 1: Setup | T001–T005 | 4 of 5 |
| Phase 2: Foundational | T006–T014 | 4 of 9 |
| Phase 3: US1 | T015–T030 | 11 of 16 |
| Phase 4: US2 | T031–T038 | 4 of 8 |
| Phase 5: US3 | T039–T046 | 4 of 8 |
| Phase 6: US4 | T047–T057 | 5 of 11 |
| Phase 7: US5 | T058–T062 | 0 of 5 |
| Phase 8: Polish | T063–T071 | 6 of 9 |
| **Total** | **71 tasks** | **38 parallelizable** |

---

## Notes

- `[P]` tasks touch different files with no inter-task dependencies — safe to run concurrently
- `downloadLocation` from photo response MUST be passed through to frontend and sent back in `POST /download/:id` — it is photo-specific (see plan.md Key Implementation Notes)
- `GET /api/v1/unsplash/photo/:id` is called on modal open, NOT on card render (T045)
- `AssignToAppPanel` MUST show 409 "Already added to this category" **inline** (not a toast) so user can change selection (T055, T056)
- All `PhotoCard` components must show photographer name for Unsplash attribution policy compliance (FR-013)
- Stop at each **Checkpoint** to validate the story independently before continuing
- Commit after each logical group of tasks
