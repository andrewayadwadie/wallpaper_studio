# Tasks: Device Image Upload

**Input**: Design documents from `/specs/008-device-image-upload/`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/api.md ✅ quickstart.md ✅

**Tests**: No test tasks generated (not requested in spec).

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label — US1=Drag-and-Drop Upload, US2=File Picker, US3=Error Handling, US4=RTL/Localization
- Exact file paths in all descriptions

---

## Phase 1: Setup (Blocking — Prisma Migration)

**Purpose**: Apply schema changes and env config that all user stories depend on. Must complete before any backend work.

**⚠️ CRITICAL**: Run before any other task — Prisma migration must be applied first.

- [X] T001 Stop all running node processes to prevent Prisma EPERM error on Windows: `powershell -Command "Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force"`
- [X] T002 Add `UploadedImage` model to `backend/prisma/schema.prisma` — fields: `id UUID PK`, `userId UUID FK→User`, `categoryId UUID FK→Category`, `storageUrl String`, `thumbUrl String`, `mimeType VarChar(100)`, `sizeBytes Int`, `isTopRated Boolean @default(false)`, `source VarChar(20) @default("upload")`, `createdAt DateTime @default(now())`; add `@@index([categoryId])`, `@@index([userId])`, `@@index([createdAt(sort: Desc)])`, `@@map("uploaded_images")`
- [X] T003 Add `uploadedImages UploadedImage[]` relation field to the `User` model in `backend/prisma/schema.prisma`
- [X] T004 Add `uploadedImages UploadedImage[]` relation field to the `Category` model in `backend/prisma/schema.prisma`
- [X] T005 Run `cd backend && npx prisma migrate dev --name add_uploaded_images` and confirm migration SQL is created in `backend/prisma/migrations/`
- [X] T006 Run `npx prisma generate` in `backend/` (after T005 completes) and confirm no TypeScript errors on Prisma client
- [X] T007 Add `STORAGE_PROVIDER` (`z.enum(['cloudinary', 'local']).default('cloudinary')`) and `UPLOAD_DIR` (`z.string().default('./uploads')`) to `backend/src/shared/config/env.ts` Zod schema
- [X] T008 Add `STORAGE_PROVIDER="cloudinary"` and `UPLOAD_DIR="./uploads"` entries with comments to `backend/.env.example`
- [X] T009 Update `@fastify/multipart` registration in `backend/src/app.ts` — change `limits: { fileSize: 5 * 1024 * 1024 }` to `limits: { fileSize: 10 * 1024 * 1024 }` (10 MB global cap; AI reference controller still enforces its own 5 MB check manually)
- [X] T010 Conditionally register `@fastify/static` in `backend/src/app.ts` when `env.STORAGE_PROVIDER === 'local'`: `app.register(fastifyStatic, { root: path.resolve(env.UPLOAD_DIR), prefix: '/uploads/' })` — import `@fastify/static` and `path`; add `@fastify/static` to `backend/package.json` if not already present

**Checkpoint**: Migration applied — `uploaded_images` table exists with all fields. `STORAGE_PROVIDER` env var available. Multipart limit is 10 MB.

---

## Phase 2: Foundational (Shared Infrastructure)

**Purpose**: Shared service, schema, API skeleton, and i18n keys that all user stories depend on. All tasks in this phase are independent and can run in parallel after Phase 1.

**⚠️ CRITICAL**: Complete before any user story phase.

- [X] T011 [P] Create `backend/src/shared/services/upload.service.ts` — exports `async function storeFile(buffer: Buffer, mimeType: string, originalName: string): Promise<StorageResult>` where `StorageResult = { storageUrl: string; thumbUrl: string; publicId?: string }`. Cloudinary branch: convert buffer to base64 data URI, call `cloudinary.uploader.upload(dataUri, { folder: 'uploads', ...(preset ? { upload_preset: preset } : {}) })`, return `{ storageUrl: result.secure_url, thumbUrl: result.secure_url, publicId: result.public_id }`. Local branch: generate `<uuid>.<ext>` filename, `mkdir(UPLOAD_DIR, recursive)`, write Buffer to `path.join(UPLOAD_DIR, filename)`, return `{ storageUrl: '/uploads/' + filename, thumbUrl: '/uploads/' + filename }`. Switch on `env.STORAGE_PROVIDER`.
- [X] T012 [P] Add `UploadImageSchema` to `backend/src/modules/content/content.schema.ts` — `z.object({ categoryId: z.string().uuid(), isTopRated: z.preprocess(v => v === 'true' || v === true, z.boolean()).default(false) })`; export `UploadImageBody` type via `z.infer<>`
- [X] T013 [P] Create `frontend/src/features/device-upload/api/uploadApi.ts` — define `UploadResult` interface (id, storageUrl, thumbUrl, mimeType, sizeBytes, isTopRated, categoryId, createdAt); export stub `async function uploadImage(file: File, categoryId: string, isTopRated: boolean, onProgress: (pct: number) => void): Promise<UploadResult>` (throw new Error('not implemented') for now)
- [X] T014 [P] Add `upload` namespace skeleton to `frontend/src/shared/i18n/locales/en/common.json` with placeholder keys: `upload.nav`, `upload.pageTitle`, `upload.pageSubtitle`, `upload.dropZone.instruction`, `upload.dropZone.or`, `upload.dropZone.browse`, `upload.dropZone.hint`, `upload.dropZone.multipleFiles`, `upload.form.app`, `upload.form.appPlaceholder`, `upload.form.category`, `upload.form.categoryPlaceholder`, `upload.form.categoryEmpty`, `upload.form.topRated`, `upload.form.submit`, `upload.form.uploading`, `upload.success.title`, `upload.success.viewInApp`, `upload.success.uploadAnother`, `upload.error.tooLarge`, `upload.error.badType`, `upload.error.uploadFailed`, `upload.error.categoryNotFound`, `upload.error.storageUnavailable`
- [X] T015 [P] Add same `upload` namespace keys with Arabic placeholder strings to `frontend/src/shared/i18n/locales/ar/common.json` (Arabic text per plan.md i18n structure)

**Checkpoint**: Shared infrastructure ready — all user story phases can now proceed in parallel.

---

## Phase 3: User Stories 1 & 2 — Core Upload Flow (Priority: P1) 🎯 MVP

**US1 Goal**: Drag a valid image onto the drop zone → preview → fill form → upload → see success state.
**US2 Goal**: Click the drop zone → OS file picker opens → select image → same flow as US1.

**Independent Test**: Navigate to `/dashboard/upload`. Drag a JPEG under 10 MB onto the zone — preview appears, form reveals. Select app + category, click Upload — progress bar fills, success state with "View in App" and "Upload Another" buttons appears.

Note: US1 and US2 share the same `DropZone.tsx` component which implements both drag events and the hidden file input click trigger.

### Backend — US1/US2

- [X] T016 Add `uploadImage(body: UploadImageBody, buffer: Buffer, mimeType: string, sizeBytes: number, userId: string)` to `backend/src/modules/content/content.service.ts` — verify category exists (throw 404 if not), call `storeFile(buffer, mimeType, 'upload')`, create `prisma.uploadedImage.create({ data: { userId, categoryId: body.categoryId, storageUrl, thumbUrl, mimeType, sizeBytes, isTopRated: body.isTopRated } })`, return the created record
- [X] T017 Add `uploadImage` handler to `backend/src/modules/content/content.controller.ts` — call `request.file()` (400 if null), read async iterator to build Buffer, check MIME type against allowed list (415 if invalid: `image/jpeg | image/png | image/gif | image/bmp | image/tiff | image/webp | image/avif | image/heic | image/svg+xml | image/x-icon`), check buffer size > 10 MB (413 if exceeded), parse fields with `UploadImageSchema.safeParse(Object.fromEntries(await request.fields()))` (422 on failure), call `contentService.uploadImage(...)`, return 201 with record data
- [X] T018 Add `POST /upload` route to `backend/src/modules/content/content.routes.ts` with `preHandler: [verifyToken]` and `contentController.uploadImage`
- [X] T019 Add **Upload Device Image** request to the Content folder in `backend/postman/wallpaper-studio.json` — POST `{{baseUrl}}/api/v1/content/upload`, Bearer token auth, form-data body with `file` (file type), `categoryId` (text), `isTopRated` (text, default "false")

### Frontend — US1/US2 (all parallel after T018)

- [X] T020 [P] [US1] [US2] Create `frontend/src/features/device-upload/components/DropZone.tsx` — renders a bordered div; tracks `isDragging` state (border turns `border-brand-cyan` on drag-over); `onDragOver`: `e.preventDefault(); setIsDragging(true)`; `onDragLeave`: `setIsDragging(false)`; `onDrop`: `e.preventDefault(); setIsDragging(false); processFile(e.dataTransfer.files[0])`; click handler triggers hidden `<input type="file" accept="image/*" ref={fileInputRef}>` for US2; `processFile(file)` validates `file.type` against allowed MIME list and `file.size` (≤10 MB), emits `onFileValid(file)` on pass or sets local `error` state on fail; shows hint text and error message; if multiple files dropped, shows `t('upload.dropZone.multipleFiles')` hint and processes only `files[0]`; RTL-safe with logical CSS classes
- [X] T021 [P] [US1] Create `frontend/src/features/device-upload/components/FilePreview.tsx` — accepts `file: File` prop; shows `<img src={URL.createObjectURL(file)}>` with `useEffect` cleanup (`URL.revokeObjectURL`); for `image/heic` MIME shows a placeholder file icon instead of broken img; displays file name and formatted size (MB) below image; RTL-safe
- [X] T022 [P] [US1] Create `frontend/src/features/device-upload/components/UploadForm.tsx` — accepts `onSubmit(categoryId, isTopRated)`, `isUploading` props; App selector uses `useQuery(['apps'], listApps)` from `appsManagementApi`; Category selector uses `useQuery(['categories', selectedAppId], () => listCategories(selectedAppId), { enabled: !!selectedAppId })`; category resets to `''` when app changes; empty state message in category select when no categories; "Add to Top Rated" checkbox; Upload button disabled when `!selectedCategoryId || isUploading`; all labels via i18n keys; RTL-safe with `htmlFor` labels and logical spacing
- [X] T023 [P] [US1] Create `frontend/src/features/device-upload/components/UploadProgressBar.tsx` — accepts `percent: number` prop (0–100); shows animated filled bar using `width: ${percent}%`; hidden when `percent === 0`; uses brand-cyan fill color; RTL-safe (bar fills from start)
- [X] T024 [P] [US1] Create `frontend/src/features/device-upload/components/UploadSuccessState.tsx` — accepts `result: UploadResult`, `onUploadAnother: () => void` props; shows uploaded image thumbnail (`result.thumbUrl`); "View in App" button links to `/dashboard/manage` (use TanStack Router `<Link>`); "Upload Another" button calls `onUploadAnother`; all text via i18n keys; RTL-safe
- [X] T025 [P] [US1] Create `frontend/src/features/device-upload/hooks/useUploadImage.ts` — manages `progress: number` state (0–100); returns `{ mutate, isPending, progress, error, reset }`; `useMutation` calls `uploadApi.uploadImage(file, categoryId, isTopRated, setProgress)`; `onSettled`: reset progress to 0
- [X] T026 [US1] Fill `frontend/src/features/device-upload/api/uploadApi.ts` — implement `uploadImage`: create `FormData`, append `file`, `categoryId`, `isTopRated.toString()`; call `axiosInstance.post<{ success: boolean; data: UploadResult }>('/api/v1/content/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' }, onUploadProgress: e => onProgress(Math.round((e.loaded * 100) / (e.total ?? 1))) })`; return `res.data.data`
- [X] T027 [US1] Create `frontend/src/pages/DeviceUploadPage.tsx` — manages page state: `idle | file-selected | uploading | success | error`; `selectedFile` state; `idle` → renders `<DropZone onFileValid={setFile}>` fullwidth; `file-selected` → renders `<FilePreview>` + `<UploadForm>` side-by-side; on form submit → sets state `uploading`, calls `mutate({ file, categoryId, isTopRated })`; `success` → renders `<UploadSuccessState result={...} onUploadAnother={reset}>`; page title + subtitle from i18n; uses `useUploadImage` hook for mutation and progress; `<UploadProgressBar percent={progress}>` shown during `uploading` state
- [X] T028 [US1] Update `frontend/src/router/index.tsx` — add `uploadRoute` under `dashboardRoute` with path `upload`; lazy import `DeviceUploadPage` from `@/pages/DeviceUploadPage`
- [X] T029 [US1] Add Upload nav item to `frontend/src/layouts/DashboardLayout.tsx` — icon `Upload` from `lucide-react`, label `t('upload.nav')`, navigates to `/dashboard/upload`; insert after the Manage nav item in the sidebar nav list

**Checkpoint**: `/dashboard/upload` loads. Drag a JPEG under 10 MB → preview shows, form appears with apps/categories. Fill form, click Upload → progress bar → success state. "View in App" navigates to `/dashboard/manage`. "Upload Another" resets the page.

---

## Phase 4: User Story 3 — Error Handling and Recovery (Priority: P2)

**Goal**: All error states display descriptive messages. Admin can recover without page refresh.

**Independent Test**: Drop a 15 MB file → "File too large" message appears. Drop a PDF → "Unsupported file type". Simulate server 503 → "Storage unavailable" with Retry button; form values are preserved.

- [X] T030 [P] [US3] Expand error display in `frontend/src/features/device-upload/components/DropZone.tsx` — confirm `error` state is set for both `badType` and `tooLarge` cases with the correct i18n key; error message renders below the drop zone in red text; drop zone resets to accept a new file (does NOT lock); existing `onFileValid` callback is NOT called on invalid files (already required by format, verify behavior)
- [X] T031 [P] [US3] Expand server error handling in `frontend/src/pages/DeviceUploadPage.tsx` — on `useUploadImage` mutation `onError`: set state to `error`, preserve `selectedFile`, `selectedAppId`, `selectedCategoryId`, `isTopRated` in state so form retains values; render error message from API response (map `CATEGORY_NOT_FOUND` → `t('upload.error.categoryNotFound')`, storage failures → `t('upload.error.storageUnavailable')`, all others → `t('upload.error.uploadFailed')`); render Retry button that re-calls mutate with same args

**Checkpoint**: All three error paths (too large, wrong type, server error) show correct messages. Form values survive server errors. Admin can retry or pick a different file without refresh.

---

## Phase 5: User Story 4 — RTL / Localization (Priority: P2)

**Goal**: All strings in EN + AR. Full RTL layout when Arabic is active.

**Independent Test**: Switch language to Arabic → all strings on upload page are in Arabic, layout is RTL (form labels align right, progress bar fills from right to left, buttons on correct side). Complete a full upload in Arabic → success state also in Arabic.

- [X] T032 [US4] Complete all `upload.*` values in `frontend/src/shared/i18n/locales/en/common.json` — verify every key added in T014 has a correct English string per plan.md i18n structure (nav, dropZone, form, success, error sections)
- [X] T033 [US4] Complete all `upload.*` values in `frontend/src/shared/i18n/locales/ar/common.json` — every key from T015 must have a correct Arabic translation: nav="رفع ملف", pageTitle="رفع صورة", pageSubtitle="ارفع صورة من جهازك وخصصها لتطبيق وفئة", dropZone.instruction="اسحب الصورة وأفلتها هنا", dropZone.browse="تصفح الملفات", dropZone.hint="يدعم JPEG و PNG و WebP والمزيد — 10 ميغابايت كحد أقصى", form.app="اختر التطبيق", form.category="اختر الفئة", form.topRated="إضافة إلى المميزة", form.submit="رفع الصورة", success.title="اكتمل الرفع!", success.viewInApp="عرض في التطبيق", success.uploadAnother="رفع صورة أخرى", error.tooLarge="حجم الملف كبير جداً — الحد الأقصى 10 ميغابايت", error.badType="نوع الملف غير مدعوم", error.uploadFailed="فشل الرفع — يرجى المحاولة مجدداً"
- [X] T034 [P] [US4] RTL audit — review all new components (`DropZone.tsx`, `FilePreview.tsx`, `UploadForm.tsx`, `UploadProgressBar.tsx`, `UploadSuccessState.tsx`, `DeviceUploadPage.tsx`) and replace any `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-` Tailwind classes with logical equivalents (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`); ensure sidebar nav item uses logical properties too

**Checkpoint**: All strings in both languages. Layout mirrors correctly in RTL mode. Upload flow works end-to-end in Arabic.

---

## Phase 6: Manage Apps Integration

**Purpose**: Make uploaded images visible in the Manage Apps page alongside Unsplash images.

- [X] T035 Extend `getCategoryImages` in `backend/src/modules/apps/categories.service.ts` — after the existing `imageAssignments` Prisma query, add a parallel `prisma.uploadedImage.findMany({ where: { categoryId }, orderBy: { createdAt: 'desc' } })`; map `UploadedImage` records to the existing `ImageSummary` shape: `{ id, imageUrl: r.storageUrl, thumbUrl: r.thumbUrl, photographerName: 'Device Upload', photographerUrl: '', description: null, isTopRated: r.isTopRated, width: 0, height: 0, assignedAt: r.createdAt.toISOString(), source: 'upload' }`; merge both arrays, sort by `assignedAt desc`, apply `skip`/`take` pagination to the merged list; return `{ images, pagination: { page, limit, total: merged.length, totalPages } }`
- [X] T036 [P] Add optional `source?: 'unsplash' | 'ai' | 'upload'` field to the `ImageSummary` interface in `frontend/src/features/apps-management/api/appsManagementApi.ts` — optional so existing code continues to compile; existing components can ignore it

**Checkpoint**: After uploading an image to a category, navigating to Manage Apps → selecting the app → expanding that category shows the uploaded image in the image grid alongside any Unsplash images.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T037 [P] Run `cd backend && npx tsc --noEmit` — fix all TypeScript errors before proceeding (common: `exactOptionalPropertyTypes` with optional Prisma fields, use spread pattern `...(x !== undefined ? { field: x } : {})`)
- [X] T038 [P] Run `cd frontend && npx tsc --noEmit` — fix all TypeScript errors (common: `useQuery` generic types, `useMutation` context types)
- [X] T039 Fix any TypeScript errors surfaced by T037 and T038
- [X] T040 [P] Check sidebar nav — confirm Upload link appears after Manage in `frontend/src/layouts/DashboardLayout.tsx` and navigates to `/dashboard/upload`; add if missing
- [X] T041 Run manual E2E validation against `quickstart.md` scenarios S1–S12 with both backend and frontend running; mark each scenario pass/fail

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 — blocks all user story phases
- **Phase 3 (US1+US2)**: Depends on Phase 2 — no dependency on US3/US4
- **Phase 4 (US3)**: Depends on Phase 3 — enhances existing components from US1/US2
- **Phase 5 (US4)**: Depends on Phase 3 — fills in i18n keys and audits RTL
- **Phase 6 (Manage Apps)**: Depends on Phase 1 (migration) — backend independent; frontend needs Phase 3
- **Phase 7 (Polish)**: Depends on all phases complete

### Within Phase 3

- Backend sequential: T016 → T017 → T018 → T019
- Frontend all parallel after T018: T020, T021, T022, T023, T024, T025 (all at once)
- Then sequential: T026 → T027 → T028 → T029

---

## Parallel Opportunities

### Phase 2 (all 5 tasks run simultaneously)
```
T011 upload.service.ts
T012 UploadImageSchema
T013 uploadApi.ts skeleton
T014 en/common.json skeleton
T015 ar/common.json skeleton
```

### Phase 3 — Backend + Frontend in parallel (after T018 completes)
```
Backend (sequential): T016 → T017 → T018 → T019
Frontend (parallel after T018): T020, T021, T022, T023, T024, T025 [all at once]
Then sequential: T026 → T027 → T028 → T029
```

### Phase 6 (backend + frontend in parallel)
```
T035 categories.service.ts extension
T036 ImageSummary interface update [P]
```

---

## Implementation Strategy

### MVP First (User Stories 1 & 2 Only)

1. Complete Phase 1: DB migration + env config (T001–T010)
2. Complete Phase 2: Foundational (T011–T015)
3. Complete Phase 3: Core upload flow backend + frontend (T016–T029)
4. **STOP and VALIDATE**: End-to-end upload works (drag-and-drop + file picker), progress bar reflects real progress, success state renders

### Incremental Delivery

1. Phase 1 + Phase 2 → Foundation ready
2. Phase 3 (US1+US2) → Full upload flow MVP, route live
3. Phase 4 (US3) → Error handling added
4. Phase 5 (US4) → Fully localized + RTL-verified
5. Phase 6 (Manage Apps) → Uploaded images visible in category grids
6. Phase 7 (Polish) → Type-safe, RTL-verified, fully validated

### Task Count Summary

| Phase | Tasks | Parallelizable |
|---|---|---|
| Phase 1: Setup | T001–T010 (10) | 0 |
| Phase 2: Foundational | T011–T015 (5) | 5 |
| Phase 3: US1+US2 Core Upload | T016–T029 (14) | 8 |
| Phase 4: US3 Error Handling | T030–T031 (2) | 2 |
| Phase 5: US4 Localization | T032–T034 (3) | 1 |
| Phase 6: Manage Apps Integration | T035–T036 (2) | 1 |
| Phase 7: Polish | T037–T041 (5) | 3 |
| **Total** | **41 tasks** | **20 parallelizable** |

---

## Notes

- `[P]` tasks touch different files with no incomplete dependencies — safe to run concurrently
- `exactOptionalPropertyTypes` is enabled — always use spread for optional Prisma fields
- Stop node before `prisma generate` on Windows to avoid EPERM DLL lock (T001)
- The `@fastify/multipart` global limit is bumped to 10 MB; the AI reference upload controller still enforces its own 5 MB check manually — no regression
- `URL.createObjectURL` in FilePreview.tsx requires cleanup via `useEffect` return to prevent memory leaks
- Axios `onUploadProgress` `e.total` can be `undefined` — always use `?? 1` as fallback to prevent division by zero
- `request.fields()` in the upload controller iterates multipart fields as an async iterable — use `Object.fromEntries(await Array.fromAsync(...))` or collect manually to build the plain object for Zod
- Cloudinary upload: use spread for `upload_preset` to avoid `exactOptionalPropertyTypes` error: `...(preset ? { upload_preset: preset } : {})`
