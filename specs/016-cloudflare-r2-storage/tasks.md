# Tasks: Replace Cloudinary with Cloudflare R2 Object Storage

**Input**: Design documents from `/specs/016-cloudflare-r2-storage/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: Not requested — no test tasks generated.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install R2 dependency, create R2 client, update environment config

- [x] T001 Install `@aws-sdk/client-s3` in `backend/package.json` via `npm install @aws-sdk/client-s3`
- [x] T002 Replace Cloudinary env vars with R2 env vars (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL) in Zod schema at `backend/src/shared/config/env.ts` — change STORAGE_PROVIDER enum from `'cloudinary' | 'local'` to `'r2' | 'local'`
- [x] T003 Create R2 S3Client module at `backend/src/shared/lib/r2.ts` — configure S3Client with region `'auto'`, endpoint from R2_ACCOUNT_ID, credentials from R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY

**Checkpoint**: R2 client is configured and importable. Env validation works at startup.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database migration and upload service swap — MUST complete before any user story work

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T004 Create Prisma migration to rename `cloudinaryUrl` → `storage_url` and `cloudinaryId` → `storage_id` in `generated_images` table — create migration SQL at `backend/prisma/migrations/20260317_rename_cloudinary_to_storage/migration.sql` and update `backend/prisma/schema.prisma` (GeneratedImage model: `storageUrl String @map("storage_url")`, `storageId String @map("storage_id")`)
- [x] T005 Replace Cloudinary upload branch with R2 PutObjectCommand in `backend/src/shared/services/upload.service.ts` — remove cloudinary import, use S3Client from `shared/lib/r2.ts`, put object with `Content-Type` header, construct public URL as `${R2_PUBLIC_URL}/${key}`, organize keys with prefixes (`uploads/`, `generated/`, `classifications/`), keep same `StorageResult` return interface

**Checkpoint**: Foundation ready — database columns renamed, upload service routes to R2.

---

## Phase 3: User Story 1 — Device Upload Uses R2 Storage (Priority: P1) 🎯 MVP

**Goal**: Admin uploads images/videos via Device Upload page and files are stored in R2 with publicly accessible URLs.

**Independent Test**: Upload an image via Device Upload, verify the returned URL starts with R2 public domain and the image loads in a browser.

### Implementation for User Story 1

- [x] T006 [US1] Verify `backend/src/modules/content/content.service.ts` calls `storeFile()` correctly — ensure `resourceType` parameter is passed for video uploads, confirm the returned `storageUrl` and `thumbUrl` are from R2
- [x] T007 [US1] Verify `backend/src/modules/content/content.controller.ts` returns correct response shape — `storageUrl` and `thumbUrl` in response should now be R2 URLs

**Checkpoint**: Device upload stores files in R2. Images and videos accessible via public URLs.

---

## Phase 4: User Story 2 — AI-Generated Images Use R2 Storage (Priority: P1)

**Goal**: AI-generated images upload to R2 instead of Cloudinary. History and preview display working URLs.

**Independent Test**: Generate an AI image, verify the response `storageUrl` points to R2, confirm it loads in preview and history.

### Implementation for User Story 2

- [x] T008 [US2] Refactor `backend/src/modules/ai/ai.service.ts` — replace direct `cloudinary.uploader.upload()` call with `storeFile()` from `shared/services/upload.service.ts`, passing `'image'` as resourceType and `'generated'` folder prefix. Update all references from `cloudinaryUrl`/`cloudinaryId` to `storageUrl`/`storageId`. Update Redis cache value shape from `{ id, cloudinaryUrl }` to `{ id, storageUrl }`.
- [x] T009 [US2] Update `backend/src/modules/ai/ai.repository.ts` — rename `CreateGeneratedImageData` interface fields from `cloudinaryUrl`/`cloudinaryId` to `storageUrl`/`storageId`. Update `saveToApp()` to use `image.storageUrl` instead of `image.cloudinaryUrl` and change `photographerUrl` from `'https://cloudinary.com'` to a generic value.
- [x] T010 [P] [US2] Update `frontend/src/features/ai-generate/api/aiApi.ts` — rename `cloudinaryUrl` to `storageUrl` in all type definitions and response mappings
- [x] T011 [P] [US2] Update `frontend/src/features/ai-generate/components/GeneratedImagePreview.tsx` — replace `image.cloudinaryUrl` with `image.storageUrl` in all `src` attributes
- [x] T012 [P] [US2] Update `frontend/src/features/ai-generate/components/GenerationHistory.tsx` — replace `item.cloudinaryUrl` with `item.storageUrl` in image `src`
- [x] T013 [P] [US2] Update `frontend/src/pages/AiGeneratePage.tsx` — replace `image.cloudinaryUrl` with `image.storageUrl` in the `downloadImage()` call

**Checkpoint**: AI image generation stores to R2. Preview, download, and history all work with R2 URLs.

---

## Phase 5: User Story 3 — Classification Thumbnails Use R2 Storage (Priority: P2)

**Goal**: Classification thumbnail uploads go to R2. List views display R2 URLs.

**Independent Test**: Create a classification with a thumbnail, verify the thumbnail URL points to R2 and displays in the classification list.

### Implementation for User Story 3

- [x] T014 [US3] Verify `backend/src/modules/apps/classifications.service.ts` uses `storeFile()` for thumbnails — confirm returned `storageUrl` is saved as `thumbnailUrl` (already storage-agnostic, should work after T005 with no changes needed; verify and document)

**Checkpoint**: Classification thumbnails stored in R2 and displayed correctly.

---

## Phase 6: User Story 4 — Environment Configuration for R2 (Priority: P1)

**Goal**: Developer can configure R2 via env vars. Startup validates all required R2 settings.

**Independent Test**: Start backend with valid R2 credentials — server starts. Remove one R2 var — server fails with clear error.

### Implementation for User Story 4

- [x] T015 [US4] Update `backend/.env.example` — remove CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_UPLOAD_PRESET; add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL with descriptions; change STORAGE_PROVIDER default to `"r2"`
- [x] T016 [US4] Update `backend/.env` — replace Cloudinary values with R2 credentials (Account ID: `8800e2dbec709a643d160e9296d3550d`, S3 endpoint derived from account ID); set STORAGE_PROVIDER to `"r2"`

**Checkpoint**: Backend starts with R2 config. Missing vars cause clear startup errors.

---

## Phase 7: User Story 5 — Remove All Cloudinary Dependencies (Priority: P2)

**Goal**: Zero Cloudinary references remain in source code, config, and packages.

**Independent Test**: `grep -ri "cloudinary" backend/src/ frontend/src/ backend/.env.example backend/package.json` returns no matches.

### Implementation for User Story 5

- [x] T017 [US5] Delete `backend/src/shared/lib/cloudinary.ts`
- [x] T018 [US5] Run `npm uninstall cloudinary` in `backend/` to remove the package
- [x] T019 [US5] Audit and remove any remaining Cloudinary references in `backend/src/` — check all files for `cloudinary` imports or string literals (excluding spec docs)
- [x] T020 [US5] Update `backend/postman/wallpaper-studio.json` — replace any `cloudinaryUrl` references with `storageUrl` in request/response examples

**Checkpoint**: Zero Cloudinary references in active codebase.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final verification across all stories

- [x] T021 Run TypeScript compilation (`npx tsc --noEmit`) in both `backend/` and `frontend/` — fix any type errors from field renames
- [x] T022 Apply database migration to running PostgreSQL instance and run `npx prisma generate`
- [x] T023 Run quickstart.md validation — start both servers, test device upload, test AI generation, verify Cloudinary grep returns zero matches

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 completion — BLOCKS all user stories
- **User Stories (Phases 3-7)**: All depend on Phase 2 completion
  - US1 (Phase 3) and US3 (Phase 5) can proceed immediately after Phase 2 (upload service already swapped)
  - US2 (Phase 4) requires Phase 2 for DB column renames
  - US4 (Phase 6) and US5 (Phase 7) are independent of other stories
- **Polish (Phase 8)**: Depends on all stories being complete

### User Story Dependencies

- **US1 (Device Upload)**: After Phase 2 — no deps on other stories
- **US2 (AI Generation)**: After Phase 2 — no deps on other stories
- **US3 (Classifications)**: After Phase 2 — no deps on other stories
- **US4 (Env Config)**: After Phase 1 — can run in parallel with Phase 2
- **US5 (Cloudinary Removal)**: After US1 + US2 + US3 complete (all Cloudinary imports must be replaced first)

### Parallel Opportunities

- T001, T002, T003 can run in parallel (Setup phase)
- T004, T005 are sequential (T005 depends on T004 for Prisma types)
- T010, T011, T012, T013 can all run in parallel (different frontend files)
- T015, T016 can run in parallel with US1/US2/US3
- T017, T018 can run in parallel

---

## Parallel Example: User Story 2 (AI Generation)

```bash
# After T008 and T009 complete (backend), launch all frontend tasks together:
Task T010: "Update aiApi.ts — rename cloudinaryUrl to storageUrl"
Task T011: "Update GeneratedImagePreview.tsx — use storageUrl"
Task T012: "Update GenerationHistory.tsx — use storageUrl"
Task T013: "Update AiGeneratePage.tsx — use storageUrl"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T003)
2. Complete Phase 2: Foundational (T004-T005)
3. Complete Phase 3: User Story 1 (T006-T007)
4. **STOP and VALIDATE**: Upload an image, verify R2 URL works
5. Continue with remaining stories

### Incremental Delivery

1. Setup + Foundational → R2 client ready, DB migrated
2. US1 (Device Upload) → Test uploads → MVP done
3. US2 (AI Generation) → Test generation → All P1 stories done
4. US3 + US4 + US5 → Complete migration, cleanup
5. Polish → Final validation

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story
- T005 is the critical task — the upload service swap is where 80% of the logic change happens
- US3 (Classifications) may need zero code changes if `storeFile()` already handles everything after T005
- Existing Cloudinary URLs in the DB are preserved — no data migration needed
- The `local` storage provider path in upload.service.ts is left untouched
