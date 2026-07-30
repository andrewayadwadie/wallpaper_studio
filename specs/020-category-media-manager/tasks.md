---

description: "Task list for Category Media Manager Modal"
---

# Tasks: Category Media Manager Modal

**Input**: Design documents from `/specs/020-category-media-manager/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/media-api.md

**Tests**: INCLUDED. The spec's acceptance criteria explicitly require them — unit tests for the selection store and hooks (Vitest) and tests for the bulk endpoints. Backend uses Vitest, not Jest (see plan.md Complexity Tracking).

**Organization**: Tasks are grouped by user story so each can be implemented, tested, and demoed independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1–US6, mapping to the user stories in spec.md
- Every task names an exact file path

## Path Conventions

Web app monorepo: `backend/src/…` and `frontend/src/…` from the repository root.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependencies and empty scaffolding so later tasks never fight over creating the same directory

- [X] T001 Add `bullmq` to dependencies in `backend/package.json` and run `npm install` in `backend/`
- [X] T002 [P] Create the media module scaffold — empty exporting stubs for `media.routes.ts`, `media.controller.ts`, `media.service.ts`, `media.repository.ts`, `media.schema.ts`, `media.cursor.ts` in `backend/src/modules/media/`
- [X] T003 [P] Create the queue scaffold — empty exporting stubs for `fileDeletion.queue.ts` and `fileDeletion.worker.ts` in `backend/src/queues/`
- [X] T004 [P] Create the frontend feature scaffold — `api/`, `hooks/`, `store/`, `components/`, `__tests__/` directories under `frontend/src/features/media/`
- [X] T005 [P] Add `FILE_DELETION_MAX_ATTEMPTS` (default 5) and `FILE_DELETION_SWEEP_INTERVAL_MS` (default 300000) to the Zod env schema in `backend/src/shared/config/env.ts`, and document both in `backend/.env.example`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Data model, shared contracts, routing surface, and the toast/i18n plumbing every story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T006 Add the `PendingFileDeletion` model plus `FileDeletionProvider` and `FileDeletionStatus` enums to `backend/prisma/schema.prisma` per data-model.md §2
- [X] T007 Add the nullable `metadata Json?` column to the `AuditLog` model in `backend/prisma/schema.prisma` per data-model.md §3
- [X] T008 Add the three composite indexes to `backend/prisma/schema.prisma` — `uploaded_images(category_id, created_at DESC, id)`, `uploaded_images(category_id, classification_id, created_at DESC, id)`, `image_assignments(category_id, assigned_at DESC, id)` — plus `pending_file_deletions(status, created_at)`
- [X] T009 Generate and apply the migration `<timestamp>_media_manager` in `backend/prisma/migrations/`, then run `npx prisma generate` (stop the dev server first to avoid the EPERM lock)
- [X] T010 Implement all shared Zod schemas in `backend/src/modules/media/media.schema.ts` — `MediaSourceSchema`, `MediaRefSchema`, `LevelScopeSchema`, `MediaItemSchema`, `GroupItemSchema`, `FailureSchema`, `BulkResultSchema`, `SelectionSchema`, `ChangesSchema` — exporting types via `z.infer<>` only
- [X] T011 [P] Implement opaque cursor `encodeCursor`/`decodeCursor` over `{ ts, source, id }` in `backend/src/modules/media/media.cursor.ts`, throwing `AppError.unprocessable` on malformed input
- [X] T012 [P] Implement `deriveStorageKey(storageUrl)` and `deleteObjects(keys, provider)` in `backend/src/shared/services/storage.service.ts`, using `DeleteObjectsCommand` for R2 and `fs.promises.unlink` for local, treating a missing file as success
- [X] T013 Extend `createAuditLog` in `backend/src/shared/services/audit.service.ts` with an optional fifth `metadata` parameter, keeping all existing call sites working unchanged, and switch it to the shared Prisma singleton from `backend/src/shared/lib/prisma.ts`
- [X] T014 Declare the three routes with `[verifyToken, verifyAdmin]` guards and per-route `config.rateLimit` (240/min children, 20/min bulk-delete, 40/min bulk-update, all keyed by `request.user.sub`) in `backend/src/modules/media/media.routes.ts`
- [X] T015 Register `mediaRoutes` under the `/api/v1` prefix in `backend/src/server.ts` so the declared full paths resolve
- [X] T016 [P] Mirror the backend Zod schemas in `frontend/src/features/media/api/media.schemas.ts`, deriving every type with `z.infer<>`
- [X] T017 [P] Implement `getCategoryChildren`, `bulkDeleteMedia`, `bulkUpdateMedia` in `frontend/src/features/media/api/media.api.ts` using the shared axios instance, parsing every response with its Zod schema
- [X] T018 [P] Implement a Zustand toast queue with auto-dismiss in `frontend/src/shared/store/useToastStore.ts`
- [X] T019 Implement the toast surface in `frontend/src/shared/components/ui/toaster.tsx` and mount it once at the app root in `frontend/src/main.tsx`
- [X] T020 Add a global `defaultOptions.mutations.onError` that pushes an error toast in `frontend/src/shared/lib/queryClient.ts`
- [X] T021 Create empty `media.json` for both locales in `frontend/src/shared/i18n/locales/en/` and `frontend/src/shared/i18n/locales/ar/`, and register the `media` namespace in `frontend/src/shared/i18n/index.ts`

**Checkpoint**: Migration applied, contracts shared, routes reachable, toasts and the `media` namespace wired — user stories can begin

---

## Phase 3: User Story 1 - Browse a category's media in one place (Priority: P1) 🎯 MVP

**Goal**: Clicking a category opens a large modal showing its media as a cursor-paginated grid, with preview, skeleton, empty, and error states

**Independent Test**: Open a category holding 100+ media items — the modal opens, the first page renders as a grid, scrolling loads more, the total is shown, and each tile renders its image or a clear fallback

### Tests for User Story 1

- [X] T022 [P] [US1] Contract test — `GET …/children` returns 401 unauthenticated and 403 for a non-admin token, in `backend/src/modules/media/__tests__/media.children.test.ts`
- [X] T023 [P] [US1] Contract test — page 2 fetched via `nextCursor` shares no item with page 1, and the merge order across both media sources is stable, in `backend/src/modules/media/__tests__/media.children.test.ts`
- [X] T024 [P] [US1] Contract test — 404 for a category in another app, 422 for a malformed cursor and for `limit` outside 1–100, in `backend/src/modules/media/__tests__/media.children.test.ts`

### Implementation for User Story 1

- [X] T025 [US1] Implement `listMediaPage(scope, cursor, limit)` in `backend/src/modules/media/media.repository.ts` — keyset predicate `(ts, id) < cursor` against both `uploadedImage` and `imageAssignment`, `limit + 1` rows from each, sole Prisma caller
- [X] T026 [US1] Implement `countLevelItems(scope)` in `backend/src/modules/media/media.repository.ts` returning the level total for the header
- [X] T027 [US1] Implement `resolveScope(scope)` ownership resolution in `backend/src/modules/media/media.service.ts` — app → category → classification, throwing `AppError.notFound` for cross-app access and `AppError.unprocessable` for `'unassigned'` on a non-classification category
- [X] T028 [US1] Implement `getChildren()` for the `MEDIA` kind in `backend/src/modules/media/media.service.ts` — merge-sort the two result sets by `(ts DESC, source ASC, id ASC)`, truncate to `limit`, compute `nextCursor`
- [X] T029 [US1] Implement `getChildren` request parsing and envelope response in `backend/src/modules/media/media.controller.ts`
- [X] T030 [P] [US1] Implement `useCategoryChildren` with `useInfiniteQuery`, `getNextPageParam` from `nextCursor`, in `frontend/src/features/media/hooks/useCategoryChildren.ts`
- [X] T031 [P] [US1] Implement `MediaGridItem` in `frontend/src/features/media/components/MediaGridItem.tsx` — `aspect-[9/16]`, `object-cover`, `loading="lazy"`, skeleton placeholder while loading, fallback on error, wrapped in `React.memo`
- [X] T032 [P] [US1] Implement `MediaGridSkeleton`, `MediaEmptyState` (with an upload call to action), and `MediaErrorState` (with retry) in `frontend/src/features/media/components/MediaStates.tsx`
- [X] T033 [US1] Implement `MediaGrid` in `frontend/src/features/media/components/MediaGrid.tsx` — `grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3`, IntersectionObserver sentinel driving `fetchNextPage`, rendering the three states from T032
- [X] T034 [P] [US1] Implement `MediaPreviewDialog` for the large single-image preview in `frontend/src/features/media/components/MediaPreviewDialog.tsx`
- [X] T035 [US1] Implement the `CategoryMediaDialog` shell in `frontend/src/features/media/components/CategoryMediaDialog.tsx` — `max-w-[90vw] max-h-[90vh]`, sticky header showing level name and total, scrollable body, sticky footer region
- [X] T036 [US1] Make the category row open the dialog in `frontend/src/features/apps-management/components/CategoryCard.tsx`, keeping the existing edit and delete controls working and not triggering the dialog
- [X] T037 [P] [US1] Add the US1 keys (dialog title, item count, preview, empty state, error state, retry) to `frontend/src/shared/i18n/locales/en/media.json` and `frontend/src/shared/i18n/locales/ar/media.json`
- [X] T038 [P] [US1] Component test — grid renders items, shows the skeleton while loading, the empty state at zero items, and the fallback for a failed image, in `frontend/src/features/media/__tests__/MediaGrid.test.tsx`

**Checkpoint**: A category's media is browsable end to end. This is the MVP — demoable on its own

---

## Phase 4: User Story 2 - Select many items at once (Priority: P1)

**Goal**: Per-item selection, tri-state master control, shift-range, whole-level selection, and an accurate live counter that stays responsive at 1,000+ tiles

**Independent Test**: Open a category with 1,000+ items, select individually, use select-all, shift-click a range, extend to the whole level — the counter stays accurate and toggling never stutters

**Depends on**: US1 (the grid it selects within)

### Tests for User Story 2

- [X] T039 [P] [US2] Unit test — toggle, clear, tri-state derivation (none/partial/all), and counter accuracy in `frontend/src/features/media/__tests__/useMediaSelectionStore.test.ts`
- [X] T040 [P] [US2] Unit test — shift-range selects the inclusive span, and falls back to the nearest valid anchor when the previous anchor is gone, in `frontend/src/features/media/__tests__/useMediaSelectionStore.test.ts`
- [X] T041 [P] [US2] Unit test — whole-level mode tracks exclusions, and downgrades back to `ids` mode when exclusions would exceed 500, in `frontend/src/features/media/__tests__/useMediaSelectionStore.test.ts`
- [X] T042 [P] [US2] Unit test — selection clears on level change and on dialog close, in `frontend/src/features/media/__tests__/useMediaSelectionStore.test.ts`

### Implementation for User Story 2

- [X] T043 [US2] Implement `useMediaSelectionStore` in `frontend/src/features/media/store/useMediaSelectionStore.ts` — discriminated `mode: 'ids' | 'level'`, `Set<string>` keyed `` `${source}:${id}` ``, exclusion set, anchor key, level total, and actions `toggle`, `selectAllLoaded`, `selectWholeLevel`, `clear`, `isSelected`
- [X] T044 [US2] Add the selection control to `frontend/src/features/media/components/MediaGridItem.tsx` — always visible on touch widths, revealed on hover on pointer devices, always visible when selected, subscribing per item via `useMediaSelectionStore(s => s.isSelected(key))`
- [X] T045 [US2] Implement click semantics in `frontend/src/features/media/components/MediaGridItem.tsx` — plain click previews when nothing is selected, toggles when a selection exists, shift-click requests a range
- [X] T046 [US2] Implement shift-range resolution against the loaded item order in `frontend/src/features/media/components/MediaGrid.tsx`, passing the resolved key span to the store
- [X] T047 [US2] Implement `SelectionToolbar` in `frontend/src/features/media/components/SelectionToolbar.tsx` — tri-state master checkbox and the "N of M selected" counter
- [X] T048 [US2] Add the "select all N at this level" control and the exclusion-cap downgrade to `frontend/src/features/media/components/SelectionToolbar.tsx`, appearing only once a partial selection exists
- [X] T049 [US2] Mount `SelectionToolbar` in the dialog header and reset selection on level change and close in `frontend/src/features/media/components/CategoryMediaDialog.tsx`
- [X] T050 [P] [US2] Add the selection keys — including the counter with all six Arabic plural forms (`_zero`, `_one`, `_two`, `_few`, `_many`, `_other`) — to `frontend/src/shared/i18n/locales/{en,ar}/media.json`
- [X] T051 [P] [US2] Component test — toggling one item does not re-render a sibling `MediaGridItem`, in `frontend/src/features/media/__tests__/MediaGridItem.test.tsx`

**Checkpoint**: Selection works and is fast, with no destructive action yet

---

## Phase 5: User Story 3 - Delete many items in one action (Priority: P1)

**Goal**: One-request bulk delete with confirmation, partial-result reporting, atomic record removal, and durable asynchronous file reclamation

**Independent Test**: Select 50 items, delete — the confirmation states "50", the tiles disappear, the total drops by 50, a success toast appears, and `pending_file_deletions` rows move `PENDING → DONE`

**Depends on**: US2 (a selection to act on)

### Tests for User Story 3

- [X] T052 [P] [US3] Contract test — 501 listed items returns 422; empty selection returns 422; unknown `source` returns 422, in `backend/src/modules/media/__tests__/media.bulkDelete.test.ts`
- [X] T053 [P] [US3] Contract test — a mix of valid, missing, and other-app refs returns 200 with the correct `succeeded`/`failed` split and `NOT_FOUND`/`WRONG_APP` reasons, in `backend/src/modules/media/__tests__/media.bulkDelete.test.ts`
- [X] T054 [P] [US3] Contract test — deleting upload items writes exactly one `pending_file_deletions` row each in the same transaction, while `unsplash` items write none, in `backend/src/modules/media/__tests__/media.bulkDelete.test.ts`
- [X] T055 [P] [US3] Contract test — `mode: 'level'` with two exclusions deletes everything at the level except those two, in one statement, in `backend/src/modules/media/__tests__/media.bulkDelete.test.ts`
- [X] T056 [P] [US3] Contract test — a successful delete writes exactly one audit row with accurate `attempted`/`affected` counts, in `backend/src/modules/media/__tests__/media.bulkDelete.test.ts`

### Implementation for User Story 3

- [X] T057 [US3] Implement `resolveSelection(scope, selection)` in `backend/src/modules/media/media.repository.ts` — returns the concrete row set for `mode: 'ids'` (partitioned by source) or the level filter minus exclusions for `mode: 'level'`
- [X] T058 [US3] Implement `bulkDelete()` in `backend/src/modules/media/media.repository.ts` — a single `prisma.$transaction` that deletes the resolved rows **and** inserts one `pending_file_deletions` row per upload item with its derived storage key
- [X] T059 [US3] Implement `bulkDelete()` business rules in `backend/src/modules/media/media.service.ts` — ownership filtering to `WRONG_APP`, missing rows to `NOT_FOUND`, batching a listed selection above 500 into successive transactions, and merging every batch into one `BulkResult`
- [X] T060 [US3] Implement the BullMQ queue and `enqueueFileDeletion()` helper in `backend/src/queues/fileDeletion.queue.ts`, reusing the existing ioredis connection from `backend/src/shared/lib/redis.ts`
- [X] T061 [US3] Implement the worker in `backend/src/queues/fileDeletion.worker.ts` — claim `PENDING` rows, call `deleteObjects`, mark `DONE`, increment `attempts` and retry with exponential backoff on failure, flip to `FAILED` at `FILE_DELETION_MAX_ATTEMPTS`, never resurrect the deleted record
- [X] T062 [US3] Enqueue the deletion job after the transaction commits in `backend/src/modules/media/media.service.ts` — never before, so a rollback cannot delete live files
- [X] T063 [US3] Start the worker with the server and drain it during graceful shutdown in `backend/src/server.ts`
- [X] T064 [US3] Write the `BULK_DELETE_MEDIA` audit row (scope, mode, counts, capped affected refs) and the structured Pino log line in `backend/src/modules/media/media.service.ts`
- [X] T065 [US3] Implement `bulkDelete` parsing and envelope response in `backend/src/modules/media/media.controller.ts`
- [X] T066 [US3] Implement `useBulkDeleteMedia` in `frontend/src/features/media/hooks/useBulkDeleteMedia.ts` — optimistic removal from the infinite-query cache, rollback in `onError`, `invalidateQueries` for the level and the category list on success, toast on both paths
- [X] T067 [US3] Split a listed selection above 500 into sequential batches and report one combined outcome in `frontend/src/features/media/hooks/useBulkDeleteMedia.ts`
- [X] T068 [US3] Implement `BulkActionsBar` in `frontend/src/features/media/components/BulkActionsBar.tsx` — animated entry when a selection exists, offering delete, edit, and clear
- [X] T069 [US3] Implement the delete confirmation stating the exact count in `frontend/src/features/media/components/BulkDeleteConfirmDialog.tsx`
- [X] T070 [US3] Mount `BulkActionsBar` in the sticky footer and clear the selection after a successful operation in `frontend/src/features/media/components/CategoryMediaDialog.tsx`
- [X] T071 [P] [US3] Add the bulk-delete keys (confirmation with count, success, partial success, failure reasons) to `frontend/src/shared/i18n/locales/{en,ar}/media.json`
- [X] T072 [P] [US3] Hook test — optimistic removal, rollback on error, invalidate on success, in `frontend/src/features/media/__tests__/useBulkDeleteMedia.test.ts`

**Checkpoint**: Bulk deletion works end to end, with durable file cleanup

---

## Phase 6: User Story 4 - Edit many items in one action (Priority: P2)

**Goal**: One-request bulk edit of the three permitted properties, with pre-validated destinations and skip-and-report collision handling

**Independent Test**: Select 20 items, move them to another category — all 20 leave the source grid and appear in the destination

**Depends on**: US2 (a selection to act on); shares the actions bar from US3

### Tests for User Story 4

- [X] T073 [P] [US4] Contract test — empty `changes` returns 422, and unknown keys are stripped before the service runs, in `backend/src/modules/media/__tests__/media.bulkUpdate.test.ts`
- [X] T074 [P] [US4] Contract test — a destination category in another app returns 422 with no row modified, and a classification outside the destination category returns 422, in `backend/src/modules/media/__tests__/media.bulkUpdate.test.ts`
- [X] T075 [P] [US4] Contract test — a move colliding on `(unsplashId, categoryId)` reports `ALREADY_IN_DESTINATION`, leaves both records intact, and still moves the rest of the batch, in `backend/src/modules/media/__tests__/media.bulkUpdate.test.ts`
- [X] T076 [P] [US4] Contract test — setting `classificationId` on an `unsplash` ref reports `IMMUTABLE_SOURCE` while uploads in the same batch succeed, in `backend/src/modules/media/__tests__/media.bulkUpdate.test.ts`

### Implementation for User Story 4

- [X] T077 [US4] Implement `findExistingAssignments(unsplashIds, destinationCategoryId)` collision pre-read in `backend/src/modules/media/media.repository.ts`
- [X] T078 [US4] Implement `bulkUpdate()` in `backend/src/modules/media/media.repository.ts` — `updateMany` per source over the resolved, collision-free ref set
- [X] T079 [US4] Implement `bulkUpdate()` business rules in `backend/src/modules/media/media.service.ts` — validate destination category belongs to the app and destination classification belongs to that category **before** any write, classify collisions as `ALREADY_IN_DESTINATION`, classify classification changes on assignments as `IMMUTABLE_SOURCE`, batch above 500
- [X] T080 [US4] Write the `BULK_UPDATE_MEDIA` audit row (including `metadata.changes`) and the structured log line in `backend/src/modules/media/media.service.ts`
- [X] T081 [US4] Implement `bulkUpdate` parsing and envelope response in `backend/src/modules/media/media.controller.ts`
- [X] T082 [US4] Implement `useBulkUpdateMedia` in `frontend/src/features/media/hooks/useBulkUpdateMedia.ts` — optimistic field update, rollback, invalidate, toast, and above-500 batching
- [X] T083 [US4] Implement `BulkEditSheet` in `frontend/src/features/media/components/BulkEditSheet.tsx` — React Hook Form with `zodResolver`, three optional fields (destination category, destination sub-category or clear, featured flag), all blank by default
- [X] T084 [US4] Block submission when no field changed, with an inline message, in `frontend/src/features/media/components/BulkEditSheet.tsx`
- [X] T085 [US4] Wire the edit action in `frontend/src/features/media/components/BulkActionsBar.tsx` to open `BulkEditSheet`
- [X] T086 [P] [US4] Add the bulk-edit keys (field labels, no-change message, success, partial success, `ALREADY_IN_DESTINATION` and `IMMUTABLE_SOURCE` reasons) to `frontend/src/shared/i18n/locales/{en,ar}/media.json`
- [X] T087 [P] [US4] Hook test — only set fields are sent, optimistic update and rollback behave, in `frontend/src/features/media/__tests__/useBulkUpdateMedia.test.ts`

**Checkpoint**: Both bulk operations work; the library can be reorganised as well as pruned

---

## Phase 7: User Story 5 - Drill into sub-categories without leaving the modal (Priority: P2)

**Goal**: Classification categories show sub-category cards plus a virtual "Unassigned" bucket, drillable in place with a depth-agnostic breadcrumb and back control

**Independent Test**: Open a classification category — cards render with covers and counts, clicking one shows its grid with full selection and bulk behaviour, and both the back control and the breadcrumb return correctly

**Depends on**: US1 (the grid reused at every level)

### Tests for User Story 5

- [X] T088 [P] [US5] Contract test — an `IMAGE_CLASSIFICATION` category returns `kind: 'GROUPS'` with per-group counts, in `backend/src/modules/media/__tests__/media.children.test.ts`
- [X] T089 [P] [US5] Contract test — the `unassigned` entry appears only when its count is above zero, and `classificationId='unassigned'` returns only uploads whose `classificationId` is null, in `backend/src/modules/media/__tests__/media.children.test.ts`

### Implementation for User Story 5

- [X] T090 [US5] Implement `listGroups(categoryId)` in `backend/src/modules/media/media.repository.ts` — classifications with their media counts, plus the count of uploads in the category with a null `classificationId`
- [X] T091 [US5] Implement the `GROUPS` branch of `getChildren()` in `backend/src/modules/media/media.service.ts` — derive `LevelKind` from category type and `classificationId`, append the `unassigned` entry only when non-empty
- [X] T092 [US5] Extend `resolveScope` in `backend/src/modules/media/media.service.ts` to accept `'unassigned'` and translate it to a null-classification filter
- [X] T093 [P] [US5] Implement `SubCategoryGrid` in `frontend/src/features/media/components/SubCategoryGrid.tsx` — cards with cover, name, and count, with the `unassigned` card visually distinct and its label supplied from translations
- [X] T094 [US5] Add the path stack (`push`, `pop`, `truncateTo`) to `frontend/src/features/media/store/useMediaSelectionStore.ts`, clearing the selection on every level change
- [X] T095 [US5] Implement `MediaBreadcrumb` in `frontend/src/features/media/components/MediaBreadcrumb.tsx` — app → category → sub-category, every ancestor clickable, rendered from the path stack with no depth assumption
- [X] T096 [US5] Route the dialog body between `SubCategoryGrid` and `MediaGrid` from the response's `kind` field, and add the back control that pops one level, in `frontend/src/features/media/components/CategoryMediaDialog.tsx`
- [X] T097 [P] [US5] Add the navigation keys (breadcrumb labels, back, unassigned label, sub-category count) to `frontend/src/shared/i18n/locales/{en,ar}/media.json`
- [X] T098 [P] [US5] Component test — drill-down renders the grid in the same dialog, breadcrumb navigation returns to the parent, and the selection clears on level change, in `frontend/src/features/media/__tests__/CategoryMediaDialog.test.tsx`

**Checkpoint**: Every category shape is fully navigable

---

## Phase 8: User Story 6 - Use the manager in Arabic and English (Priority: P2)

**Goal**: Complete AR/EN coverage with correct Arabic plurals, and a correctly mirrored RTL layout

**Independent Test**: Walk the whole flow in Arabic — no untranslated text, no layout defects, the counter uses the right plural form at 0, 1, 2, 3, 11, and 100

**Depends on**: US1–US5 (the surfaces being translated)

- [X] T099 [US6] Audit every component under `frontend/src/features/media/components/` for hardcoded JSX strings and replace each with a `media` namespace key
- [X] T100 [US6] Complete and align `frontend/src/shared/i18n/locales/en/media.json` and `frontend/src/shared/i18n/locales/ar/media.json` so both files have identical key sets with no missing entries
- [X] T101 [US6] Verify and fix the Arabic plural forms for the selection counter and every other count-bearing string in `frontend/src/shared/i18n/locales/ar/media.json`
- [X] T102 [US6] Replace directional utilities with logical ones (`ms-`/`me-`/`ps-`/`pe-`/`start-`/`end-`/`text-start`) across `frontend/src/features/media/components/` so RTL mirrors without per-direction overrides
- [X] T103 [US6] Verify the dialog keeps its level and selection state when the language is switched while open, in `frontend/src/features/media/components/CategoryMediaDialog.tsx`
- [X] T104 [P] [US6] Test — a missing key in either locale fails the suite, guarding against future drift, in `frontend/src/features/media/__tests__/i18n.test.ts`
- [ ] T105 [US6] Manually verify the full flow in RTL and LTR per quickstart.md step 13, checking breadcrumb order, grid flow, toolbar, and footer mirroring

**Checkpoint**: All six user stories complete and independently demoable

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T106 Implement the periodic sweep that re-enqueues `PENDING` rows older than `FILE_DELETION_SWEEP_INTERVAL_MS` in `backend/src/queues/fileDeletion.worker.ts`
- [X] T107 Add the admin-only `GET /api/v1/health/queues` route returning pending/failed counts and oldest pending age in `backend/src/modules/health/health.routes.ts`
- [X] T108 [P] Increment a Redis failure counter and log each retry exhaustion and recorded orphan in `backend/src/queues/fileDeletion.worker.ts`
- [X] T109 [P] Verify no service in `backend/src/modules/media/` constructs its own `PrismaClient` — all database access goes through `media.repository.ts` using the shared singleton
- [X] T110 [P] Add the three new endpoints to the Postman collection in `backend/postman/wallpaper-studio.json`
- [X] T111 [P] Update `CLAUDE.md` with the media module paths, the queue directory, and the note that `getCategoryImages` must not be reused for paginated listing
- [ ] T112 Measure SC-003 — toggle selection in a grid of 1,000+ loaded items and confirm it registers under 100 ms with no scroll stutter
- [ ] T113 Measure SC-010 — delete 500 items and confirm the response returns in under 5 seconds regardless of file reclamation time
- [X] T114 Run `npx tsc --noEmit` and `eslint --max-warnings 0` in both `backend/` and `frontend/`, fixing every error and warning
- [ ] T115 Run the full quickstart.md validation, including the durability check (restart the backend mid-delete and confirm `PENDING` rows are still processed)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: needs Setup — **blocks every user story**
- **US1 (Phase 3)**: needs Foundational
- **US2 (Phase 4)**: needs US1 — selection operates on the grid US1 builds
- **US3 (Phase 5)**: needs US2 — deletion acts on a selection
- **US4 (Phase 6)**: needs US2; reuses the actions bar built in US3 (T068), so T085 needs T068
- **US5 (Phase 7)**: needs US1 only — independent of US2/US3/US4
- **US6 (Phase 8)**: needs whichever stories shipped; full pass needs US1–US5
- **Polish (Phase 9)**: needs US3 (worker) and all stories for the final gates

### Critical Path

`T001 → T009 (migration) → T010 (schemas) → T025–T029 (children endpoint) → T033/T035 (grid + dialog) → T043 (selection store) → T058 (transactional delete) → T061 (worker)`

### Within Each User Story

Tests → repository → service → controller → route → frontend hook → components → i18n keys.

### Parallel Opportunities

- T002–T005 all in parallel (distinct directories and files)
- T011, T012 in parallel after T010; T016, T017, T018 in parallel with them (frontend vs backend)
- All contract tests within a story run in parallel — they are written before the implementation they cover
- **US5 can be built alongside US2/US3/US4** by a second developer: it touches `SubCategoryGrid`, `MediaBreadcrumb`, and the `GROUPS` service branch, none of which US2–US4 modify. Only T094 (path stack in the selection store) and T096 (dialog body routing) collide — sequence those two against US2's T043 and US1's T035
- Locale-key tasks (T037, T050, T071, T086, T097) are parallel within their story but all touch the same two JSON files, so they must not run in parallel *across* stories

---

## Parallel Example: User Story 3

```bash
# All five bulk-delete contract tests, written before implementation:
Task: "501 listed items returns 422 in backend/src/modules/media/__tests__/media.bulkDelete.test.ts"
Task: "Mixed valid/missing/other-app refs split correctly"
Task: "Upload items write one outbox row each, unsplash items write none"
Task: "mode:'level' with exclusions deletes the level minus those items"
Task: "One audit row per operation with accurate counts"

# Then backend and frontend split cleanly:
Task: "Implement bulkDelete transaction in backend/src/modules/media/media.repository.ts"   # dev A
Task: "Implement useBulkDeleteMedia in frontend/src/features/media/hooks/useBulkDeleteMedia.ts"  # dev B
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1 Setup → Phase 2 Foundational → Phase 3 US1
2. **STOP and VALIDATE**: open a large category, scroll, preview, confirm empty and error states
3. Demoable: administrators can finally see what a category holds

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. **+ US1** → browsing works → demo (MVP)
3. **+ US2** → selection works, still non-destructive → demo
4. **+ US3** → bulk delete, the feature's core value → demo
5. **+ US4** → bulk reorganisation → demo
6. **+ US5** → classification categories fully navigable → demo
7. **+ US6** → Arabic parity and RTL verified → ship
8. **+ Polish** → sweep, health signal, performance gates

### Parallel Team Strategy

After Foundational: developer A takes the US1 → US2 → US3 → US4 spine (each depends on the last); developer B takes US5 from the start, since it needs only US1's grid, then picks up US6 once US3 lands.

---

## Notes

- **Do not reuse `categoriesService.getCategoryImages`** — it loads every row of both tables into memory and slices, the exact behaviour FR-005 exists to prevent
- Media identity is always `(source, id)`, never a bare id — only uploads own a stored file
- The outbox row **must** be written inside the delete transaction; writing it afterwards reopens the crash window the design closes
- `lucide-react` has no `ImageSearch` — use `Search`
- Commit after each task or logical group; stop at any checkpoint to validate a story independently
- Total: 115 tasks
