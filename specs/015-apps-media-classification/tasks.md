# Tasks: Enhanced Apps & Media Classification

**Input**: Design documents from `/specs/015-apps-media-classification/`
**Prerequisites**: plan.md (required), spec.md (required), data-model.md, contracts/api.md, research.md, quickstart.md

**Tests**: Not explicitly requested — test tasks are omitted.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Database schema changes and Prisma client regeneration — foundation for all stories

- [x] T001 Add `CategoryType` enum (IMAGES, VIDEOS, IMAGE_CLASSIFICATION), `MediaType` enum (IMAGE, VIDEO), extend App model with 6 new optional fields (about, privacyPolicy, termsOfUse, androidShareLink, iphoneShareLink, contactEmail), add `type` field (CategoryType, default IMAGES) to Category model, create Classification model with @@unique([name, categoryId]) and @@map("classifications"), extend UploadedImage with `mediaType` (default IMAGE) and `classificationId` (nullable FK → Classification, onDelete: Cascade) in `backend/prisma/schema.prisma` — see data-model.md for full schema
- [x] T002 Run `npx prisma migrate dev --name apps_media_classification` to generate and apply the migration in `backend/prisma/migrations/`. If Docker EPERM, stop dev server first, then run. Verify existing categories default to IMAGES and existing uploaded_images default to IMAGE
- [x] T003 Run `npx prisma generate` to regenerate the Prisma client with new types (stop dev server first to avoid EPERM on Windows)

**Checkpoint**: Database schema updated, Prisma client regenerated with new types available

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared i18n keys needed across all stories

**⚠️ CRITICAL**: All stories reference new i18n keys — add them before UI work begins

- [x] T004 [P] Add English i18n keys for app profile fields (manage.app.form.about, .privacyPolicy, .termsOfUse, .androidShareLink, .iphoneShareLink, .contactEmail — labels + placeholders), category type keys (manage.category.form.type, manage.category.type.images, .videos, .imageClassification), classification keys (manage.classification.addNew, .edit, .delete, .deleteConfirm, .deleteConfirmWithImages, .noClassifications, .manageClassifications, .form.name, .form.thumbnail), and upload media type keys (upload.mediaType.images, .videos, .select, upload.classification, upload.classificationPlaceholder, upload.error.badVideoType, upload.error.videoTooLarge, upload.error.classificationRequired, upload.error.categoryTypeMismatch) in `frontend/src/shared/i18n/locales/en/common.json`
- [x] T005 [P] Add Arabic i18n translations for all keys added in T004 in `frontend/src/shared/i18n/locales/ar/common.json`

**Checkpoint**: i18n keys ready — UI implementation can begin

---

## Phase 3: User Story 1 — Expanded App Profile (Priority: P1) 🎯 MVP

**Goal**: Admin can create/edit apps with 6 new profile fields. Public read-only endpoint exposes profile for mobile apps.

**Independent Test**: Create a new app filling all profile fields, save, re-open edit modal, verify all fields persist. Call public profile endpoint without auth and confirm response.

### Implementation for User Story 1

- [x] T006 [P] [US1] Extend `CreateAppSchema` and `UpdateAppSchema` Zod schemas with optional fields: about (z.string()), privacyPolicy (z.string()), termsOfUse (z.string()), androidShareLink (z.string().url()), iphoneShareLink (z.string().url()), contactEmail (z.string().email()) — all optional, with URL/email validation when provided — in `backend/src/modules/apps/apps.schema.ts`
- [x] T007 [P] [US1] Add `GetAppProfileSchema` Zod schema for the public profile response (id, name, about, privacyPolicy, termsOfUse, androidShareLink, iphoneShareLink, contactEmail) in `backend/src/modules/apps/apps.schema.ts`
- [x] T008 [US1] Extend `createApp()` and `updateApp()` in `backend/src/modules/apps/apps.service.ts` to pass through the 6 new fields to Prisma create/update calls. Ensure `getApp()` and `listApps()` return all new fields (Prisma includes them automatically after schema change)
- [x] T009 [US1] Add `getAppProfile()` method to `backend/src/modules/apps/apps.service.ts` — fetches app by ID and returns only profile fields (id, name, about, privacyPolicy, termsOfUse, androidShareLink, iphoneShareLink, contactEmail). Throws AppError.notFound if app doesn't exist
- [x] T010 [US1] Add `getAppProfile` controller handler in `backend/src/modules/apps/apps.controller.ts` — calls service.getAppProfile(), returns standard envelope
- [x] T011 [US1] Add public route `GET /api/v1/apps/:id/profile` in `backend/src/modules/apps/apps.routes.ts` — NO auth guards (verifyToken/verifyAdmin omitted). Register alongside existing protected routes
- [x] T012 [P] [US1] Extend `AppFormModal.tsx` in `frontend/src/features/apps-management/components/AppFormModal.tsx` — add form fields for about (Textarea), privacyPolicy (Textarea), termsOfUse (Textarea), androidShareLink (Input type=url), iphoneShareLink (Input type=url), contactEmail (Input type=email). Use React Hook Form with extended Zod schema. Pre-populate on edit. Organize fields in logical groups (basic info, legal, sharing, contact). All labels use i18n keys from T004
- [x] T013 [P] [US1] Extend `createApp()` and `updateApp()` API functions in `frontend/src/features/apps-management/api/appsManagementApi.ts` to include the 6 new fields in request payloads. Update TypeScript types for App to include new fields

**Checkpoint**: App profile CRUD complete. Admin can create/edit apps with all new fields. Public profile endpoint works without auth.

---

## Phase 4: User Story 2 — Category Types (Priority: P1)

**Goal**: Categories have a type (images/videos/image_classification) set at creation, displayed as badge, immutable after creation. Existing categories default to "images".

**Independent Test**: Create 3 categories (one each type), verify type badges. Edit a category — type should be visible but disabled. Filter categories by type via API.

### Implementation for User Story 2

- [x] T014 [P] [US2] Extend `CreateCategorySchema` in `backend/src/modules/apps/categories.schema.ts` to add required `type` field: `z.enum(['images', 'videos', 'image_classification'])`. Ensure `UpdateCategorySchema` does NOT include a `type` field (immutability). Add `ListCategoriesQuerySchema` with optional `type` filter param
- [x] T015 [US2] Extend `createCategory()` in `backend/src/modules/apps/categories.service.ts` to map the `type` string value to the Prisma `CategoryType` enum and pass to Prisma create. Extend `updateCategory()` to explicitly exclude `type` from the update payload (reject or ignore if provided). Extend `listCategories()` to accept optional `type` filter and pass as Prisma `where` clause
- [x] T016 [US2] Update the list categories route handler in `backend/src/modules/apps/categories.controller.ts` to parse `?type=` query param using `ListCategoriesQuerySchema` and pass to service
- [x] T017 [P] [US2] Extend `CategoryFormModal.tsx` in `frontend/src/features/apps-management/components/CategoryFormModal.tsx` — add a Select/RadioGroup for category type with 3 options (Images, Videos, Image Classification) using i18n labels. Show selector only in create mode. In edit mode, display the type as a disabled/read-only field. Update Zod schema to require type on create
- [x] T018 [P] [US2] Extend `CategoryCard.tsx` in `frontend/src/features/apps-management/components/CategoryCard.tsx` — add a Badge component (Shadcn Badge) showing the category type with color coding (e.g., cyan for images, purple for videos, brand-muted for classification). Use i18n keys for badge labels
- [x] T019 [P] [US2] Extend `createCategory()` API function in `frontend/src/features/apps-management/api/appsManagementApi.ts` to include `type` in the POST body. Extend `listCategories()` to accept optional `type` query param. Update Category TypeScript type to include `type: 'IMAGES' | 'VIDEOS' | 'IMAGE_CLASSIFICATION'`

**Checkpoint**: Category types fully functional. Three types available, badges visible, type immutable on edit, API supports type filter.

---

## Phase 5: User Story 3 — Image Classification System (Priority: P2)

**Goal**: Within IMAGE_CLASSIFICATION categories, admin can CRUD classifications (name + thumbnail). Images are grouped by classification when viewing the category.

**Independent Test**: Create an IMAGE_CLASSIFICATION category, add 2 classifications with thumbnails, upload images to each, verify grouped display. Delete a classification and confirm cascade.

**Depends on**: Phase 4 (US2 — category types must exist)

### Implementation for User Story 3

- [x] T020 [P] [US3] Create `backend/src/modules/apps/classifications.schema.ts` — define Zod schemas: `CreateClassificationSchema` (name: string max 200, required), `UpdateClassificationSchema` (name: optional string max 200), `ClassificationParamsSchema` (appId, categoryId, classificationId as UUID params). These are for the JSON/form fields; thumbnail file is handled separately via multipart
- [x] T021 [P] [US3] Create `backend/src/modules/apps/classifications.service.ts` — implement: `listClassifications(categoryId)` returns classifications with imageCount (count of UploadedImages per classificationId); `createClassification(categoryId, name, thumbnailFile)` validates category type is IMAGE_CLASSIFICATION, uploads thumbnail via upload.service, creates DB record; `updateClassification(classificationId, name?, thumbnailFile?)` updates fields, re-uploads thumbnail if provided; `deleteClassification(classificationId, actorId)` counts images, cascade-deletes (Prisma cascade handles DB), removes storage files best-effort, creates audit log entry with action DELETE_CLASSIFICATION. Use AppError for validation (category type mismatch → 400, duplicate name → 409, not found → 404)
- [x] T022 [US3] Create `backend/src/modules/apps/classifications.controller.ts` — implement handlers: `list`, `create` (multipart: parse name field + thumbnail file), `update` (multipart: parse optional name + optional thumbnail), `delete`. Each handler calls service methods and returns standard envelope response per contracts/api.md
- [x] T023 [US3] Register classification routes in `backend/src/modules/apps/apps.routes.ts` — add nested routes under `/apps/:appId/categories/:categoryId/classifications` with verifyToken + verifyAdmin guards: GET (list), POST (create, multipart), PATCH /:classificationId (update, multipart), DELETE /:classificationId (delete)
- [x] T024 [P] [US3] Create `frontend/src/features/apps-management/api/classificationsApi.ts` — implement API functions: `listClassifications(appId, categoryId)`, `createClassification(appId, categoryId, formData)` (multipart), `updateClassification(appId, categoryId, classificationId, formData)` (multipart), `deleteClassification(appId, categoryId, classificationId)`. Define Classification TypeScript type with id, name, thumbnailUrl, categoryId, imageCount, createdAt, updatedAt
- [x] T025 [P] [US3] Create `frontend/src/features/apps-management/hooks/useClassifications.ts` — TanStack Query hooks: `useClassifications(appId, categoryId)` query hook, `useCreateClassification()` mutation with optimistic cache update, `useUpdateClassification()` mutation, `useDeleteClassification()` mutation with cache invalidation
- [x] T026 [US3] Create `frontend/src/features/apps-management/components/ClassificationList.tsx` — renders a list of classification cards within an IMAGE_CLASSIFICATION category. Each card shows thumbnail, name, image count. Includes "Add Classification" button. Shows empty state message (i18n: manage.classification.noClassifications) when no classifications exist. Includes edit/delete action buttons per card
- [x] T027 [US3] Create `frontend/src/features/apps-management/components/ClassificationFormModal.tsx` — Shadcn Dialog with React Hook Form. Fields: name (Input, required), thumbnail (file input with image preview, required on create, optional on edit). Uses Zod validation. Handles multipart FormData submission via the create/update mutation hooks
- [x] T028 [US3] Create `frontend/src/features/apps-management/components/ClassificationImageGrid.tsx` — extends the existing ImageGrid component concept. When viewing an IMAGE_CLASSIFICATION category, groups images by classificationName. Each group has a header showing classification thumbnail + name. Falls back to standard grid for non-classification categories
- [x] T029 [US3] Integrate classification UI into the manage page — in `frontend/src/features/apps-management/components/CategoryCard.tsx` or the category detail view, add a "Manage Classifications" button that is visible ONLY for categories with type IMAGE_CLASSIFICATION. Clicking it renders ClassificationList. Wire delete confirmation dialog to show image count (i18n: manage.classification.deleteConfirmWithImages)
- [x] T030 [US3] Update `getCategoryImages` in `backend/src/modules/apps/categories.service.ts` (or equivalent in apps.service.ts) to include `classificationId` and `classificationName` in the response for UploadedImages. Accept optional `?classificationId=` query param to filter images by classification. Join classification name via Prisma include/select

**Checkpoint**: Classification system complete. Admin can CRUD classifications, images grouped by classification, cascade deletion works with audit logging.

---

## Phase 6: User Story 4 — Updated Upload Flow: Media Type Selection (Priority: P2)

**Goal**: Upload page has Images/Videos toggle. Category dropdown filters by selected media type. Classification dropdown appears for IMAGE_CLASSIFICATION categories.

**Independent Test**: Select "Images" — only IMAGES and IMAGE_CLASSIFICATION categories shown. Select "Videos" — only VIDEOS categories shown. Select IMAGE_CLASSIFICATION category — classification dropdown appears.

**Depends on**: Phase 4 (US2 — category types for filtering)

### Implementation for User Story 4

- [x] T031 [P] [US4] Extend `UploadImageSchema` in `backend/src/modules/content/content.schema.ts` — add required `mediaType` field: `z.enum(['image', 'video'])`, add optional `classificationId` field: `z.string().uuid().optional()`. Add validation refinement: if mediaType is 'video', classificationId must not be provided
- [x] T032 [US4] Extend `uploadImage()` in `backend/src/modules/content/content.service.ts` — accept `mediaType` and `classificationId` params. Validate category type matches mediaType (image → IMAGES or IMAGE_CLASSIFICATION; video → VIDEOS). If category type is IMAGE_CLASSIFICATION, require classificationId and verify the classification exists and belongs to the category. If classificationId provided, verify it belongs to the selected category. Map mediaType string to Prisma MediaType enum. Pass mediaType and classificationId to Prisma create for UploadedImage
- [x] T033 [US4] Extend upload controller in `backend/src/modules/content/content.controller.ts` — extract `mediaType` and `classificationId` from multipart fields. Pass to service. Return mediaType and classificationId in response body per contracts/api.md
- [x] T034 [P] [US4] Create `frontend/src/features/device-upload/components/MediaTypeSelector.tsx` — a segmented toggle with two buttons ("Images" / "Videos") using Shadcn Button variants. Accepts `value` and `onChange` props. Uses i18n keys (upload.mediaType.images, upload.mediaType.videos). Styled with brand tokens (active = brand-cyan border/text)
- [x] T035 [P] [US4] Create `frontend/src/features/device-upload/components/ClassificationSelect.tsx` — a Select dropdown populated by `useClassifications(appId, categoryId)`. Accepts appId, categoryId, value, onChange. Only rendered when selected category type is IMAGE_CLASSIFICATION. Shows placeholder (i18n: upload.classificationPlaceholder). Disabled until a category is selected
- [x] T036 [US4] Extend `UploadForm.tsx` in `frontend/src/features/device-upload/components/UploadForm.tsx` — add `mediaType` prop. Filter categories by type when populating the category dropdown: if mediaType='image', show categories where type is IMAGES or IMAGE_CLASSIFICATION; if mediaType='video', show only VIDEOS categories. When an IMAGE_CLASSIFICATION category is selected, render ClassificationSelect component. Disable Upload button until classification is selected (when required). Pass classificationId to upload API call
- [x] T037 [US4] Extend `DeviceUploadPage.tsx` in `frontend/src/pages/DeviceUploadPage.tsx` — add `mediaType` state (default: 'image'). Render MediaTypeSelector above the DropZone. Pass mediaType to UploadForm. When mediaType changes, reset selected app, category, and clear files (call dispatch to clear batch state)
- [x] T038 [US4] Extend `uploadApi.ts` in `frontend/src/features/device-upload/api/uploadApi.ts` — add `mediaType` and optional `classificationId` params to the `uploadImage()` function. Append them to the FormData before POST. Update TypeScript types for upload request/response to include new fields
- [x] T039 [US4] Extend `listCategories()` API call in `frontend/src/features/apps-management/api/appsManagementApi.ts` (or device-upload equivalent) to pass `?type=` query param when fetching categories for the upload form, so the backend filters by category type

**Checkpoint**: Upload flow supports media type selection, category filtering by type, and classification assignment for IMAGE_CLASSIFICATION categories.

---

## Phase 7: User Story 5 — Video Upload Validation & Storage (Priority: P3)

**Goal**: Video files validated by MIME type and 50 MB size limit on both client and server. Stored via Cloudinary with resource_type: 'video'. Record persisted with mediaType: VIDEO.

**Independent Test**: Upload MP4 via "Videos" mode — confirm success. Upload >50 MB video — confirm client rejection. Upload JPEG in "Videos" mode — confirm type rejection.

**Depends on**: Phase 6 (US4 — media type selector must exist)

### Implementation for User Story 5

- [x] T040 [P] [US5] Extend `backend/src/shared/services/upload.service.ts` — add VIDEO_MIME_TYPES constant array (video/mp4, video/quicktime, video/x-msvideo, video/x-matroska, video/webm, video/x-flv, video/x-ms-wmv). Add VIDEO_MAX_SIZE constant (50 * 1024 * 1024). Export a `validateUpload(file, mediaType)` function or extend existing validation to branch on mediaType: use IMAGE_MIME_TYPES + 10MB for 'image', VIDEO_MIME_TYPES + 50MB for 'video'. For Cloudinary upload, pass `resource_type: 'video'` when mediaType is 'video'
- [x] T041 [US5] Extend upload validation in `backend/src/modules/content/content.service.ts` — when processing an upload with mediaType='video', call the updated validation with video MIME types and 50 MB limit. Pass `resource_type: 'video'` to Cloudinary upload call. For video thumbUrl, use the Cloudinary video URL itself (no separate thumbnail generation — out of scope)
- [x] T042 [P] [US5] Extend client-side file validation in `frontend/src/features/device-upload/components/DropZone.tsx` — accept a `mediaType` prop. When mediaType='video', change the accepted MIME types to video types and max size to 50 MB. Update the file input `accept` attribute dynamically. For video files, show a video file icon placeholder instead of image preview in FilePreview
- [x] T043 [US5] Extend `useBatchUpload.ts` in `frontend/src/features/device-upload/hooks/useBatchUpload.ts` — accept `mediaType` param. In the `validateFile()` function, branch validation by mediaType: use image MIME whitelist + 10 MB for 'image', video MIME whitelist + 50 MB for 'video'. Update validation error i18n keys (upload.error.badVideoType, upload.error.videoTooLarge)

**Checkpoint**: Full video upload pipeline works end-to-end. Client validates video types/size, server validates and stores via Cloudinary, record persisted with mediaType: VIDEO.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: RTL verification, edge cases, and cleanup

- [x] T044 [P] Verify all new UI components render correctly in RTL (Arabic) layout — test AppFormModal with new fields, CategoryFormModal with type selector, CategoryCard type badge, ClassificationList, ClassificationFormModal, MediaTypeSelector, ClassificationSelect. Fix any layout issues (mirrored padding, text alignment, icon direction)
- [x] T045 [P] Verify edge cases: switching media type resets form state, empty classification category shows empty state, category type immutable in edit mode (field disabled), duplicate classification name shows inline error, invalid email/URL in app profile shows inline error, app with no matching category type shows disabled upload button
- [x] T046 Run quickstart.md validation — execute all curl commands from `specs/015-apps-media-classification/quickstart.md` and verify responses match expected format. Test: create app with all fields, public profile endpoint, create categories of each type, create classification, upload image to classification, upload video

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 (Prisma types needed for i18n key naming, but can run in parallel in practice)
- **US1 (Phase 3)**: Depends on Phase 1 + 2 — independent of all other stories
- **US2 (Phase 4)**: Depends on Phase 1 + 2 — independent of US1
- **US3 (Phase 5)**: Depends on Phase 1 + 2 + **Phase 4 (US2)** — needs category types
- **US4 (Phase 6)**: Depends on Phase 1 + 2 + **Phase 4 (US2)** — needs category types for filtering
- **US5 (Phase 7)**: Depends on Phase 1 + 2 + **Phase 6 (US4)** — needs media type selector
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

```
Phase 1 (Setup) ─────────────────────────────────────────────────┐
Phase 2 (i18n) ──────────────────────────────────────────────────┤
                                                                 │
       ┌─────────────────────────────────────────────────────────┤
       │                                                         │
       ▼                                                         ▼
Phase 3 (US1: App Profile) ──── independent          Phase 4 (US2: Category Types)
                                                         │               │
                                                         ▼               ▼
                                               Phase 5 (US3)    Phase 6 (US4)
                                               Classifications  Upload Flow
                                                                         │
                                                                         ▼
                                                               Phase 7 (US5)
                                                               Video Upload
                                                                         │
                                                                         ▼
                                                               Phase 8 (Polish)
```

- **US1 (App Profile)** and **US2 (Category Types)** can run in parallel after foundational phase
- **US3** and **US4** can run in parallel after US2 completes
- **US5** requires US4

### Parallel Opportunities

- T004 + T005 (i18n EN + AR) — different files
- T006 + T007 (app schemas) — same file but independent additions
- T012 + T013 (frontend app form + API) — different files
- T014 + T017 + T018 + T019 (category backend schema + frontend components) — different files
- T020 + T021 (classification schema + service) — different files but service depends on schema types
- T024 + T025 (classification API + hooks) — different files, hooks depend on API types
- T031 + T034 + T035 (upload schema + media selector + classification select) — different files
- T040 + T042 (backend + frontend video validation) — different codebases

---

## Implementation Strategy

### MVP First (US1 + US2 Only)

1. Complete Phase 1: Setup (migration + Prisma generate)
2. Complete Phase 2: Foundational (i18n keys)
3. Complete Phase 3: US1 — App Profile (backend + frontend)
4. Complete Phase 4: US2 — Category Types (backend + frontend)
5. **STOP and VALIDATE**: Test both stories independently
6. Deploy/demo — apps have full profiles, categories have types

### Incremental Delivery

1. Setup + Foundational → Schema + i18n ready
2. US1 (App Profile) → Test independently → Deployable
3. US2 (Category Types) → Test independently → Deployable
4. US3 (Classifications) → Test independently → Deployable
5. US4 (Upload Flow) → Test independently → Deployable
6. US5 (Video Upload) → Test independently → Deployable
7. Polish → RTL/edge cases verified → Production ready

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- US1 and US2 are both P1 priority and can be implemented in parallel
- US3 and US4 are both P2 priority but US3 needs US2, US4 needs US2
- US5 is P3 and needs US4 — must be last user story implemented
- All new Zod schemas should use `z.infer<>` for TypeScript type derivation
- Use existing patterns: AppError for errors, audit log for destructive actions, Shadcn components for UI
- Cloudinary video upload uses same SDK — just pass `resource_type: 'video'`
- Stop dev server before `prisma generate` on Windows to avoid EPERM
