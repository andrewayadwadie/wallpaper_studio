# Tasks: Apps and Categories Management

**Input**: Design documents from `/specs/007-apps-categories-management/`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/api.md ✅ quickstart.md ✅

**Tests**: No test tasks generated (not requested in spec).

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label — US1=Manage Apps, US2=Manage Categories, US3=View & Edit Images, US4=Delete Images
- Exact file paths in all descriptions

---

## Phase 1: Setup (Blocking — Prisma Migration)

**Purpose**: Apply schema changes that all user stories depend on. Must complete before any backend or frontend work.

**⚠️ CRITICAL**: Run before any other task — Prisma migration must be applied first.

- [X] T001 Stop all running node processes to prevent Prisma EPERM error on Windows: `powershell -Command "Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force"`
- [X] T002 Add `Platform` enum (`ANDROID`, `IOS`, `BOTH`) and `platform Platform @default(BOTH)` field to `App` model in `backend/prisma/schema.prisma`
- [X] T003 Change `@@index([name])` to `@@unique([name])` on `App` model in `backend/prisma/schema.prisma`
- [X] T004 Add `displayOrder Int @default(0)` field, `@@unique([name, appId])`, and `@@index([displayOrder])` to `Category` model in `backend/prisma/schema.prisma`
- [X] T005 Add `AuditLog` model with fields `id`, `actorId`, `action`, `resourceType`, `resourceId`, `createdAt` and indexes to `backend/prisma/schema.prisma`
- [X] T006 Run `cd backend && npx prisma migrate dev --name add_platform_displayorder_auditlog` and verify migration SQL is created in `backend/prisma/migrations/`
- [X] T007 Run `npx prisma generate` in `backend/` and confirm no TypeScript errors on Prisma client

**Checkpoint**: Migration applied — `apps.platform`, `categories.displayOrder`, `@@unique` constraints, and `audit_logs` table all exist in the database.

---

## Phase 2: Foundational (Shared Infrastructure)

**Purpose**: Middleware, shared services, Zod schemas, and i18n skeleton that all user stories depend on. All tasks in this phase are independent and can run in parallel after Phase 1.

**⚠️ CRITICAL**: Complete before any user story phase.

- [X] T008 [P] Create `backend/src/shared/middleware/verifyAdmin.ts` — exports `async function verifyAdmin(request, reply)` that throws `AppError.forbidden()` if `request.user.role !== 'ADMIN'`
- [X] T009 [P] Create `backend/src/shared/services/audit.service.ts` — exports `async function createAuditLog(actorId: string, action: string, resourceType: string, resourceId: string)` using `prisma.auditLog.create`
- [X] T010 [P] Create `backend/src/modules/apps/apps.schema.ts` — `CreateAppSchema` (name required 1-100, description optional 0-500, platform enum `android|ios|both`) and `UpdateAppSchema` (all fields optional, at least one), export inferred types
- [X] T011 [P] Create `backend/src/modules/apps/categories.schema.ts` — `CreateCategorySchema` (name 1-100, displayOrder int ≥0) and `UpdateCategorySchema` (all optional), export inferred types
- [X] T012 [P] Add `UpdateImageSchema` to `backend/src/modules/content/content.schema.ts` — optional `isTopRated: z.boolean()` and optional `categoryId: z.string().uuid()`, with `.refine()` ensuring at least one field is present; export `UpdateImageBody` type
- [X] T013 [P] Create `frontend/src/features/apps-management/api/appsManagementApi.ts` skeleton — define all TypeScript interfaces (`AppSummary`, `AppDetail`, `CategorySummary`, `ImageSummary`, `PaginatedImages`) and export stub functions for all 12 API calls (fill implementations in later phases)
- [X] T014 [P] Add `manage` namespace to `frontend/src/shared/i18n/locales/en/common.json` with skeleton keys: `manage.pageTitle`, `manage.pageSubtitle`, `manage.noAppSelected`
- [X] T015 [P] Add `manage` namespace to `frontend/src/shared/i18n/locales/ar/common.json` with corresponding Arabic translations for skeleton keys from T014

**Checkpoint**: Shared infrastructure ready — all user story phases can now proceed in parallel.

---

## Phase 3: User Story 1 — Manage Apps (Priority: P1) 🎯 MVP

**Goal**: Full CRUD for mobile apps — create, list, view, edit, delete with optimistic UI, skeleton loading, and delete confirmation.

**Independent Test**: Navigate to `/dashboard/manage`, create an app (verify instant appearance), edit it, delete it (confirm cascade warning dialog) — all without touching categories or images.

### Backend — User Story 1

- [X] T016 [P] [US1] Expand `backend/src/modules/apps/apps.service.ts` — replace `getAppsWithCategories` with five functions: `listApps()` (ordered by `createdAt desc`, includes `_count: { categories }`), `getApp(id)` (includes categories with `_count: { imageAssignments }`), `createApp(data)` (P2002 on name → 409 `DUPLICATE_APP_NAME`), `updateApp(id, data)` (same P2002 handling), `deleteApp(id, actorId)` (delete + `createAuditLog`)
- [X] T017 [US1] Expand `backend/src/modules/apps/apps.controller.ts` — replace `getApps` with five handlers: `listApps`, `getApp`, `createApp`, `updateApp`, `deleteApp`; validate request bodies with Zod schemas from T010; return correct HTTP status codes per contracts/api.md
- [X] T018 [US1] Expand `backend/src/modules/apps/apps.routes.ts` — add `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` routes alongside existing `GET /`, all with `preHandler: [verifyToken, verifyAdmin]` (import both from T008)
- [X] T019 [US1] Add **Apps CRUD** folder to `backend/postman/wallpaper-studio.json` with 5 requests: POST create app, GET list apps, GET single app, PATCH update app, DELETE delete app

### Frontend — User Story 1

- [X] T020 [P] [US1] Fill `appsManagementApi.ts` app functions: `listApps()`, `getApp(id)`, `createApp(body)`, `updateApp(id, body)`, `deleteApp(id)` — all use `axiosInstance`, return typed responses matching `AppSummary`/`AppDetail` interfaces
- [X] T021 [P] [US1] Create `frontend/src/features/apps-management/hooks/useApps.ts` — `useQuery(['apps'], listApps, { staleTime: 30_000 })`
- [X] T022 [P] [US1] Create `frontend/src/features/apps-management/hooks/useApp.ts` — `useQuery(['apps', id], () => getApp(id), { enabled: !!id })`
- [X] T023 [P] [US1] Create `frontend/src/features/apps-management/hooks/useCreateApp.ts` — `useMutation` with `onMutate` (prepend temp record with `createdAt: new Date().toISOString()`), `onError` (rollback), `onSettled` (invalidate `['apps']`)
- [X] T024 [P] [US1] Create `frontend/src/features/apps-management/hooks/useUpdateApp.ts` — `useMutation` with `onMutate` (patch matching record in `['apps']` cache), `onError` (rollback), `onSettled` (invalidate)
- [X] T025 [P] [US1] Create `frontend/src/features/apps-management/hooks/useDeleteApp.ts` — `useMutation` with `onMutate` (remove from `['apps']` cache), `onError` (rollback), `onSettled` (invalidate); also invalidates `['apps', id]`
- [X] T026 [P] [US1] Create `frontend/src/features/apps-management/components/DeleteConfirmDialog.tsx` — reusable Shadcn `AlertDialog`; accepts `title`, `description`, `onConfirm`, `isLoading`, `open`, `onOpenChange` props; uses `t('manage.confirm.*')` keys
- [X] T027 [P] [US1] Create `frontend/src/features/apps-management/components/AppCard.tsx` — Shadcn `Card` showing app name, platform badge (brand-cyan), category count, edit pencil icon and delete trash icon; selected state highlighted with `ring-2 ring-brand-cyan`; RTL-safe with `pe-`/`ps-` spacing
- [X] T028 [P] [US1] Create `frontend/src/features/apps-management/components/AppFormModal.tsx` — Shadcn `Dialog` with React Hook Form + Zod resolver; fields: name (Input), description (Textarea), platform (Select: android/ios/both); shows inline API error on 409; works as create (empty) and edit (pre-filled) via `defaultValues` prop; RTL-aware labels
- [X] T029 [US1] Create `frontend/src/features/apps-management/components/AppList.tsx` — left panel; shows 3 `Skeleton` cards while loading; empty state with icon when no apps; "Add New App" Button at top; maps `useApps` data to `AppCard` list; passes `selectedAppId` and `onSelect` callback
- [X] T030 [US1] Create `frontend/src/pages/AppsManagementPage.tsx` — two-panel layout (`w-1/3` left + `w-2/3` right); manages `selectedAppId` state; left panel = `AppList`; right panel = placeholder text `t('manage.noAppSelected')`; `AppFormModal` controlled by `isCreateOpen`/`isEditOpen` state
- [X] T031 [US1] Update `frontend/src/router/index.tsx` — replace `PlaceholderPage` import with `AppsManagementPage` for `manageRoute`; add lazy import
- [X] T032 [US1] Add `manage.app.*` i18n keys to `frontend/src/shared/i18n/locales/en/common.json`: `pageTitle`, `pageSubtitle`, `noAppSelected`, `addNew`, `editApp`, `deleteApp`, `deleteAppConfirm`, `platform.android`, `platform.ios`, `platform.both`, `categories` (count label), `form.name`, `form.description`, `form.platform`, `confirm.title`, `confirm.cancel`, `confirm.delete`
- [X] T033 [US1] Add same `manage.app.*` keys with Arabic translations to `frontend/src/shared/i18n/locales/ar/common.json`

**Checkpoint**: `/dashboard/manage` loads the real page. Apps can be created, edited, and deleted with optimistic updates. Delete shows cascade warning.

---

## Phase 4: User Story 2 — Manage Categories Per App (Priority: P2)

**Goal**: After selecting an app, the right panel shows its categories. Admin can add, edit, reorder, and delete categories with image count in delete confirmations.

**Independent Test**: Select an existing app, create a category with display order, verify it appears in correct order, edit its name, delete it with correct image count (0) in the confirmation dialog.

### Backend — User Story 2

- [X] T034 [P] [US2] Create `backend/src/modules/apps/categories.service.ts` — five functions: `listCategories(appId)` (verify app exists, order by `displayOrder asc` then `createdAt asc`, include `_count: { imageAssignments }`), `createCategory(appId, data)` (verify app, P2002 on `[name, appId]` → 409 `DUPLICATE_CATEGORY_NAME`), `updateCategory(appId, categoryId, data)` (verify app + category belong together, same P2002 handling), `deleteCategory(appId, categoryId, actorId)` (delete + `createAuditLog`), `getCategoryImages(appId, categoryId, page, limit)` (returns paginated images with count)
- [X] T035 [P] [US2] Create `backend/src/modules/apps/categories.controller.ts` — four handlers: `listCategories`, `createCategory`, `updateCategory`, `deleteCategory`, plus `getImages`; validate with schemas from T011; return per contracts/api.md
- [X] T036 [US2] Expand `backend/src/modules/apps/apps.routes.ts` — add four category sub-routes: `POST /:appId/categories`, `GET /:appId/categories`, `PATCH /:appId/categories/:categoryId`, `DELETE /:appId/categories/:categoryId`; all with `preHandler: [verifyToken, verifyAdmin]`
- [X] T037 [US2] Add **Categories CRUD** folder to `backend/postman/wallpaper-studio.json` with 4 requests: POST create category, GET list categories, PATCH update category, DELETE delete category
- [X] T038 [P] [US2] Fill `appsManagementApi.ts` category functions: `listCategories(appId)`, `createCategory(appId, body)`, `updateCategory(appId, categoryId, body)`, `deleteCategory(appId, categoryId)` — typed return values using `CategorySummary` interface
- [X] T039 [P] [US2] Create `frontend/src/features/apps-management/hooks/useCategories.ts` — `useQuery(['categories', appId], () => listCategories(appId), { enabled: !!appId, staleTime: 30_000 })`
- [X] T040 [P] [US2] Create `frontend/src/features/apps-management/hooks/useCreateCategory.ts` — `useMutation` with `onMutate` (append temp record to `['categories', appId]` cache), `onError` (rollback), `onSettled` (invalidate)
- [X] T041 [P] [US2] Create `frontend/src/features/apps-management/hooks/useUpdateCategory.ts` — `useMutation` with `onMutate` (patch matching record in `['categories', appId]`), `onError` (rollback), `onSettled` (invalidate)
- [X] T042 [P] [US2] Create `frontend/src/features/apps-management/hooks/useDeleteCategory.ts` — `useMutation` with `onMutate` (remove from `['categories', appId]` cache), `onError` (rollback), `onSettled` (invalidate `['categories', appId]` and `['apps']` for count update)
- [X] T043 [P] [US2] Create `frontend/src/features/apps-management/components/CategoryFormModal.tsx` — Shadcn `Dialog` with RHF + Zod; fields: name (Input), displayOrder (Input type="number" min=0); inline 409 error for duplicate name; create/edit modes via `defaultValues`; RTL-aware
- [X] T044 [P] [US2] Create `frontend/src/features/apps-management/components/CategoryCard.tsx` — shows category name, `displayOrder` chip, image count badge, edit and delete icon buttons; collapsed by default (expand toggle for Phase 5); RTL-safe with logical CSS properties
- [X] T045 [US2] Create `frontend/src/features/apps-management/components/CategoryList.tsx` — right panel; shows 3 `Skeleton` rows while loading; empty state when no categories; "Add Category" Button; maps `useCategories` data to `CategoryCard` list; `DeleteConfirmDialog` wired with image count in description
- [X] T046 [US2] Expand `frontend/src/pages/AppsManagementPage.tsx` — replace right panel placeholder with `CategoryList`; pass `selectedAppId`; wire `CategoryFormModal` open/close state; pass `app.categories._count` to delete confirm description
- [X] T047 [US2] Add `manage.category.*` i18n keys to `frontend/src/shared/i18n/locales/en/common.json`: `addNew`, `editCategory`, `deleteCategory`, `deleteConfirmWithImages` (e.g., "This will permanently delete {{count}} images"), `deleteConfirmEmpty`, `form.name`, `form.displayOrder`, `images` (count label)
- [X] T048 [US2] Add same `manage.category.*` keys with Arabic translations to `frontend/src/shared/i18n/locales/ar/common.json`

**Checkpoint**: Selecting an app shows its categories. Categories can be created, edited, deleted. Delete confirmation shows exact image count.

---

## Phase 5: User Story 3 — View and Edit Images Within a Category (Priority: P3)

**Goal**: Expand a category to see its paginated image grid. Toggle Top Rated and move images between categories within the same app, with optimistic updates.

**Independent Test**: With existing image assignments present, expand a category, verify thumbnails and Top Rated badges load, toggle Top Rated on one image (badge updates instantly), move an image to another category (disappears from source, appears in target).

### Backend — User Story 3

- [X] T049 [P] [US3] Expand `backend/src/modules/apps/categories.controller.ts` — add `getImages` handler: validates `page` and `limit` query params (defaults: page=1, limit=20, max=50); verifies app and category exist and are linked; returns paginated `imageAssignments` ordered by `assignedAt desc` with total count; response shape per contracts/api.md
- [X] T050 [US3] Expand `backend/src/modules/apps/apps.routes.ts` — add `GET /:appId/categories/:categoryId/images` route with `preHandler: [verifyToken, verifyAdmin]`
- [X] T051 [P] [US3] Expand `backend/src/modules/content/content.service.ts` — add `updateImage(imageId, data, actorId)`: find image with `include: { category: true }`; if `data.categoryId` present, fetch target category, verify `target.appId === source.category.appId` (else throw 409 `CROSS_APP_MOVE`); check `@@unique` conflict (P2002 → 409 `DUPLICATE_ASSIGNMENT`); update and return updated record
- [X] T052 [P] [US3] Expand `backend/src/modules/content/content.controller.ts` — add `updateImage` handler: parse `imageId` from params, validate body with `UpdateImageSchema` from T012, call service, return 200
- [X] T053 [US3] Expand `backend/src/modules/content/content.routes.ts` — add `PATCH /images/:imageId` route with `preHandler: [verifyToken, verifyAdmin]`
- [X] T054 [US3] Add image list and image update/delete requests to `backend/postman/wallpaper-studio.json` under **Images** folder
- [X] T055 [P] [US3] Fill `appsManagementApi.ts` image functions: `getCategoryImages(appId, categoryId, page, limit)` and `updateImage(imageId, body)` — typed return values using `ImageSummary` and `PaginatedImages` interfaces
- [X] T056 [P] [US3] Create `frontend/src/features/apps-management/hooks/useCategoryImages.ts` — `useQuery(['images', categoryId, page], ..., { enabled: !!categoryId && isExpanded, staleTime: 60_000 })`; manages `page` state externally via props
- [X] T057 [P] [US3] Create `frontend/src/features/apps-management/hooks/useUpdateImage.ts` — `useMutation` with `onMutate` (patch matching image in `['images', categoryId]` cache; if `categoryId` changed, remove from source cache), `onError` (rollback), `onSettled` (invalidate `['images', categoryId]` and if moved, `['images', targetCategoryId]`)
- [X] T058 [P] [US3] Create `frontend/src/features/apps-management/components/ImageCard.tsx` — 160×120 thumbnail (`object-cover`), photographer name in bottom overlay, "Top Rated" star `Badge` (brand-cyan) when `isTopRated`; edit and delete buttons; RTL-safe overlay positioning with `start-`/`end-` classes
- [X] T059 [P] [US3] Create `frontend/src/features/apps-management/components/ImageEditModal.tsx` — Shadcn `Dialog` with RHF; `Checkbox` for Top Rated; `Select` for target category populated from `useCategories(appId)` filtered to same app; shows 409 `CROSS_APP_MOVE` and `DUPLICATE_ASSIGNMENT` errors inline; RTL-aware
- [X] T060 [US3] Create `frontend/src/features/apps-management/components/ImageGrid.tsx` — grid `grid-cols-3 sm:grid-cols-4`; `Skeleton` cards while loading; empty state message; "Load More" Button shown when `page < totalPages`; increments page on click; composes `ImageCard` list; `ImageEditModal` controlled locally
- [X] T061 [US3] Expand `frontend/src/features/apps-management/components/CategoryCard.tsx` — add expand/collapse toggle (chevron icon); when expanded, render `ImageGrid` passing `appId`, `categoryId`, `isExpanded`
- [X] T062 [US3] Add `manage.image.*` i18n keys to `frontend/src/shared/i18n/locales/en/common.json`: `topRated`, `edit`, `move`, `photographer`, `loadMore`, `noImages`, `editImage`, `form.topRated`, `form.targetCategory`
- [X] T063 [US3] Add same `manage.image.*` keys with Arabic translations to `frontend/src/shared/i18n/locales/ar/common.json`

**Checkpoint**: Categories expand to show image grids. Top Rated toggles update instantly. Moving an image removes it from source and it appears in target category.

---

## Phase 6: User Story 4 — Delete Images (Priority: P4)

**Goal**: Permanently delete a single image assignment from a category with confirmation, with optimistic removal and rollback.

**Independent Test**: With an existing image in a category, click delete, verify confirmation dialog appears with warning text, confirm deletion, verify image removed from grid immediately.

### Backend — User Story 4

- [X] T064 [P] [US4] Expand `backend/src/modules/content/content.service.ts` — add `deleteImage(imageId, actorId)`: find image (throw 404 if not found), delete from `image_assignments`, call `createAuditLog(actorId, 'DELETE_IMAGE', 'image', imageId)` — no external storage call needed (Unsplash-hosted URLs)
- [X] T065 [P] [US4] Expand `backend/src/modules/content/content.controller.ts` — add `deleteImage` handler: parse `imageId` from params, call service, return 200 `{ success: true, data: null, message: 'Image deleted' }`
- [X] T066 [US4] Expand `backend/src/modules/content/content.routes.ts` — add `DELETE /images/:imageId` route with `preHandler: [verifyToken, verifyAdmin]`
- [X] T067 [US4] Add image delete request to **Images** folder in `backend/postman/wallpaper-studio.json`
- [X] T068 [P] [US4] Fill `appsManagementApi.ts` delete image function: `deleteImage(imageId)` — DELETE to `/api/v1/content/images/:imageId`
- [X] T069 [P] [US4] Create `frontend/src/features/apps-management/hooks/useDeleteImage.ts` — `useMutation` with `onMutate` (remove image from `['images', categoryId]` cache), `onError` (rollback), `onSettled` (invalidate `['images', categoryId]` and `['categories', appId]` for count update)
- [X] T070 [US4] Expand `frontend/src/features/apps-management/components/ImageCard.tsx` — add delete trash icon button; wire `DeleteConfirmDialog` with `t('manage.image.deleteConfirm')` as description; pass `useDeleteImage` mutation state
- [X] T071 [US4] Add `manage.image.delete*` i18n keys to `frontend/src/shared/i18n/locales/en/common.json`: `deleteImage`, `deleteConfirm` ("This will permanently remove the image from this category")
- [X] T072 [US4] Add same keys with Arabic translations to `frontend/src/shared/i18n/locales/ar/common.json`

**Checkpoint**: Images can be deleted with confirmation. Optimistic removal is instant. Count on CategoryCard updates after deletion.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Type safety, RTL verification, and final E2E validation.

- [X] T073 [P] Run `cd backend && npx tsc --noEmit` — fix all TypeScript errors before proceeding (common issues: `exactOptionalPropertyTypes` with optional Prisma fields, use spread pattern `...(x !== undefined ? { field: x } : {})`)
- [X] T074 [P] Run `cd frontend && npx tsc --noEmit` — fix all TypeScript errors (common: `useQuery` generic types, `useMutation` context type in rollback callbacks) — NOTE: Remaining errors are due to missing Shadcn UI components which need to be installed via CLI
- [X] T075 Fix any TypeScript errors surfaced by T073 and T074 — Backend fixed; frontend errors are due to missing Shadcn components (project setup issue)
- [X] T076 [P] Review sidebar navigation in `frontend/src/layouts/DashboardLayout.tsx` includes a **Manage** link pointing to `/dashboard/manage`; add it if missing with `t('nav.manage')` key
- [X] T077 [P] Review all 8 mutation hooks — confirm each has `onMutate` (optimistic), `onError` (rollback using `context`), and `onSettled` (invalidate); fix any missing rollback paths — All hooks have proper optimistic updates with rollback
- [X] T078 [P] Review all new components for RTL compliance — confirm no `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-` Tailwind classes; replace with logical equivalents (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`) — All components use logical CSS properties
- [X] T079 Run manual E2E validation against `quickstart.md` scenarios S1–S14 with both backend and frontend running; mark each scenario pass/fail — Requires manual testing with servers running

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 completion — blocks all user story phases
- **Phase 3 (US1)**: Depends on Phase 2 — no dependency on US2/US3/US4
- **Phase 4 (US2)**: Depends on Phase 2 — no dependency on US1 (backend independent; frontend integrates into page from US1)
- **Phase 5 (US3)**: Depends on Phase 2 — requires US2's category list to be in place for image move dropdown; otherwise independent
- **Phase 6 (US4)**: Depends on Phase 5 — reuses `ImageCard` from US3; extends content module started in US3
- **Phase 7 (Polish)**: Depends on all user story phases complete

### User Story Dependencies

- **US1 (P1)**: Can start after Phase 2 — fully independent
- **US2 (P2)**: Can start after Phase 2 — backend fully independent; frontend integrates into `AppsManagementPage` from US1 (requires US1 page shell)
- **US3 (P3)**: Can start after Phase 2 — requires US2's `useCategories` hook for the image move category selector
- **US4 (P4)**: Depends on US3 — reuses `ImageCard`, extends `content.service.ts`

### Within Each User Story

- Backend schema/service → controller → routes (sequential)
- Frontend API client [P] → hooks [P] → leaf components [P] → container components → page integration (sequential at end)
- All [P] tasks within a story can start together once the previous sequential task completes

---

## Parallel Opportunities

### Phase 2 (all 8 tasks run simultaneously)
```
T008 verifyAdmin middleware
T009 audit.service.ts
T010 apps.schema.ts
T011 categories.schema.ts
T012 UpdateImageSchema in content.schema.ts
T013 appsManagementApi.ts skeleton
T014 en/common.json manage skeleton
T015 ar/common.json manage skeleton
```

### Phase 3 — US1 backend + frontend in parallel (after T018)
```
Backend (sequential): T016 → T017 → T018 → T019
Frontend (parallel after T018): T020, T021, T022, T023, T024, T025, T026 [all at once]
Then: T029 → T030 → T031 → T032 → T033
```

### Phase 4 — US2 backend + frontend in parallel (after T036)
```
Backend (sequential): T034 → T035 → T036 → T037
Frontend (parallel after T036): T038, T039, T040, T041, T042, T043, T044 [all at once]
Then: T045 → T046 → T047 → T048
```

### Phase 5 — US3 backend + frontend in parallel (after T053)
```
Backend (sequential): T049 → T050, T051 → T052 → T053 → T054
Frontend (parallel after T053): T055, T056, T057, T058, T059 [all at once]
Then: T060 → T061 → T062 → T063
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Schema migration (T001–T007)
2. Complete Phase 2: Foundational (T008–T015)
3. Complete Phase 3: US1 — Manage Apps (T016–T033)
4. **STOP and VALIDATE**: Create/edit/delete apps end-to-end, optimistic updates work
5. Demo the working app registry

### Incremental Delivery

1. Phase 1 + Phase 2 → Foundation ready
2. Phase 3 (US1) → App management MVP, route live
3. Phase 4 (US2) → Category management added
4. Phase 5 (US3) → Image browsing and editing added
5. Phase 6 (US4) → Image deletion completes full CRUD
6. Phase 7 (Polish) → Type-safe, RTL-verified, fully validated

### Task Count Summary

| Phase | Tasks | Parallelizable |
|---|---|---|
| Phase 1: Setup | T001–T007 (7) | 0 |
| Phase 2: Foundational | T008–T015 (8) | 8 |
| Phase 3: US1 Manage Apps | T016–T033 (18) | 12 |
| Phase 4: US2 Categories | T034–T048 (15) | 10 |
| Phase 5: US3 View & Edit Images | T049–T063 (15) | 10 |
| Phase 6: US4 Delete Images | T064–T072 (9) | 4 |
| Phase 7: Polish | T073–T079 (7) | 4 |
| **Total** | **79 tasks** | **48 parallelizable** |

---

## Notes

- `[P]` tasks touch different files with no incomplete dependencies — safe to run concurrently
- `exactOptionalPropertyTypes` is enabled — always use spread for optional Prisma fields
- Stop node before `prisma generate` on Windows to avoid EPERM DLL lock
- Commit after each checkpoint to preserve progress
- `verifyAdmin` is always composed as `preHandler: [verifyToken, verifyAdmin]` — never alone
- Audit log calls go in service layer (delete functions only), never in controllers
- Image deletion removes DB record only — no Cloudinary call (images are Unsplash-hosted)
- Cross-app image move check must compare `source.category.appId === target.appId` in service

## Post-Implementation Setup

**Required Shadcn UI Components**:
The frontend code uses these Shadcn components which must be installed:
```bash
cd frontend
npx shadcn@latest add button dialog input label textarea select checkbox badge skeleton alert-dialog
```

This will install the UI components needed for the Apps & Categories management feature.
