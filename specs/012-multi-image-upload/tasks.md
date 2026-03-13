# Tasks: Multi-Image Upload

**Input**: Design documents from `/specs/012-multi-image-upload/`
**Branch**: `012-multi-image-upload`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/ ✅ quickstart.md ✅

**Scope**: Frontend-only. Backend endpoint (`POST /api/v1/content/upload`) is reused unchanged.
**Tests**: Not requested — no test tasks generated.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no peer dependencies)
- **[Story]**: User story this task belongs to (US1–US4)
- All paths relative to `frontend/src/`

---

## Phase 1: Setup

**Purpose**: Create the shared TypeScript type foundation all phases depend on.

- [x] T001 Create `features/device-upload/types/batch.ts` with `FileEntryStatus` union, `FileEntry` interface, `BatchState` interface, and `BatchAction` discriminated union — as specified in data-model.md. Export `UploadResult` re-export from `../api/uploadApi` for convenience.

**Checkpoint**: Types compile with zero errors (`tsc --noEmit`).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that ALL user stories depend on. No user story work can begin until this phase is complete.

**⚠️ CRITICAL**: Phases 3–6 block on this phase.

- [x] T002 Add all `upload.batch.*` i18n keys to `shared/i18n/locales/en/common.json` — keys listed in quickstart.md (counter, uploading, noValidFiles, clearAll, addMore, uploadBatch, uploadAnother, goToManage, summary, navGuard, duplicate, maxFiles, remove)
- [x] T003 [P] Add Arabic translations for all `upload.batch.*` keys to `shared/i18n/locales/ar/common.json` (parallel with T002 — different file)
- [x] T004 Implement `features/device-upload/hooks/useBatchUpload.ts`: `useReducer`-based hook with all `BatchAction` handlers, bounded concurrency pool (max 5 slots via `useRef` counter + pending queue), `ADD_FILES` action that validates each file (type + size + 50-file cap + `name::size` dedup fingerprint) and fires a `duplicate` toast for skipped files, and derived values: `validEntries`, `validCount`, `completedCount`, `errorCount`, `uploadingCount`, `hasUploadsInProgress`, `allResolved`, `canUpload`. The concurrency scheduler MUST call `uploadImage` from `api/uploadApi.ts` with per-entry `onProgress` dispatching `SET_PROGRESS`. On resolve dispatch `SET_RESULT`; on reject dispatch `SET_ERROR` with mapped error message (use error code mapping from `contracts/upload-api.md`). After each upload settles, free the slot and start the next pending entry. Expose: `entries`, `dispatch`, `startUpload(categoryId, isTopRated)`, `retryEntry(id)`, derived values above.
- [x] T005 Modify `features/device-upload/components/DropZone.tsx`: change `<input>` to `multiple`, change `onFileValid(file: File)` prop to `onFilesAdded(files: File[])`, pass all `e.dataTransfer.files` (not just `[0]`) to prop, remove the `multipleFiles` single-file hint, keep drag-over visual feedback. Do NOT validate here — validation moves to `useBatchUpload` `ADD_FILES`.

**Checkpoint**: `useBatchUpload` and types compile. DropZone accepts multiple files.

---

## Phase 3: User Story 1 — Select and Upload Multiple Images (Priority: P1) 🎯 MVP

**Goal**: Admin can drag/pick multiple files, see a thumbnail grid, assign app+category, upload all valid files with per-card progress and top-level counter, and see the batch summary.

**Independent Test**: Drag 3 valid JPEGs → grid shows 3 cards → select app/category → click Upload → 3 progress bars advance → all 3 turn green → summary "3 of 3 files uploaded successfully". Navigate to Manage Apps and confirm all 3 images appear.

- [x] T006 [P] [US1] Create `features/device-upload/components/FileCard.tsx`: accepts `entry: FileEntry` and `onRemove: (id: string) => void` props. Renders thumbnail (object URL for non-HEIC, `<FileImage>` placeholder for HEIC), filename (truncated), formatted file size. When `status === 'uploading'` renders `<UploadProgressBar percent={entry.progress} />`. When `status === 'success'` renders a green overlay with checkmark icon and "Uploaded" label. When `status === 'error'` renders red error message (`entry.uploadError`) and Retry button (wired in Phase 5 — for now render disabled). Remove (×) button always visible, calls `onRemove(entry.id)`, `aria-label={t('upload.batch.remove')}`.
- [x] T007 [P] [US1] Create `features/device-upload/components/BatchGrid.tsx`: accepts `entries: FileEntry[]`, `onRemove: (id: string) => void`, `onClearAll: () => void`, `onAddMore: () => void` props. Renders a responsive CSS grid (2 cols on mobile, 3+ on desktop via Tailwind `grid-cols-2 md:grid-cols-3 lg:grid-cols-4`). Maps entries to `<FileCard>`. Shows "Clear All" button and "Add More" button above the grid when `entries.length > 0`. (Button actions wired in Phase 6 — render them but they can be no-ops here.)
- [x] T008 [P] [US1] Create `features/device-upload/components/BatchProgressCounter.tsx`: accepts `uploadingCount: number`, `completedCount: number`, `total: number` props. Renders the top-level status line using `t('upload.batch.uploading', { active: uploadingCount })` and `t('upload.batch.counter', { completed: completedCount, total })`. Only visible when `uploadingCount > 0 || completedCount > 0`. Use `aria-live="polite"` on the wrapper element.
- [x] T009 [US1] Replace `pages/DeviceUploadPage.tsx` single-file state machine with the batch flow: import and use `useBatchUpload`; render `<DropZone onFilesAdded={...} />` always visible as the file entry point; render `<BatchGrid>` when `entries.length > 0`; render `<BatchProgressCounter>` when uploads are in progress; render `<UploadForm onSubmit={handleSubmit} isUploading={hasUploadsInProgress} />` below the grid when `entries.length > 0`; Upload button label shows `t('upload.batch.uploadBatch', { count: validCount })`; disable Upload button when `!canUpload`; on form submit call `startUpload(categoryId, isTopRated)`; when `allResolved` render summary banner (see T010) instead of the form.
- [x] T010 [US1] Modify `features/device-upload/components/UploadSuccessState.tsx`: add a batch summary variant (prop `mode: 'single' | 'batch'`). In `'batch'` mode display `t('upload.batch.summary', { success: successCount, total: totalCount })`, a "Upload Another Batch" button calling `onUploadAnother`, and a "Go to Manage Apps" button navigating to `/dashboard/manage`. Keep existing single-file mode unchanged.

**Checkpoint**: Full happy-path batch upload works end-to-end. 3 files → grid → assign → upload → summary.

---

## Phase 4: User Story 2 — Mixed Batch: Valid and Invalid Files (Priority: P1)

**Goal**: Invalid files (wrong type, too large) are flagged immediately on their card with an error badge; they are excluded from the upload automatically; the Upload button shows the correct valid-only count.

**Independent Test**: Drop 2 valid JPEGs + 1 file > 10 MB. Confirm the oversized card shows "File too large" error badge immediately. Click Upload — confirm only 2 requests are sent. Confirm the 2 valid cards succeed.

- [x] T011 [US2] Update `features/device-upload/components/FileCard.tsx`: when `entry.status === 'invalid'` render a red error badge overlay on the thumbnail area showing `entry.validationError`. Add a muted "invalid" visual treatment (reduced opacity or red border) to the card. The Remove (×) button remains active for invalid cards.
- [x] T012 [US2] Update `pages/DeviceUploadPage.tsx`: ensure the Upload button label reads `t('upload.batch.uploadBatch', { count: validCount })` — showing only the count of valid (non-invalid) entries. Disable the Upload button entirely when `validCount === 0`.
- [x] T013 [P] [US2] Add "No valid files to upload" empty state message to `pages/DeviceUploadPage.tsx`: when `entries.length > 0 && validCount === 0` show a muted info message `t('upload.batch.noValidFiles')` below the grid in place of the Upload button.

**Checkpoint**: Drop a mixed batch — invalid cards show error badges; Upload button count reflects valid files only; submitting a batch with some invalid files only uploads the valid ones.

---

## Phase 5: User Story 3 — Per-File Upload Error Handling (Priority: P2)

**Goal**: When a file fails during upload, its card shows the error + a Retry button. Retrying re-uploads only that file without affecting other cards.

**Independent Test**: Start a 3-file batch. Simulate a server error on file 2 (e.g., temporarily wrong categoryId). File 2 card shows red error + Retry. Files 1 and 3 succeed. Click Retry on file 2 — it re-uploads independently and succeeds.

- [x] T014 [US3] Add `RETRY_FILE` action to `useBatchUpload.ts` reducer and expose `retryEntry(id: string)` from the hook. The action sets the entry status back to `'pending'` and resets `progress` to 0 and `uploadError` to undefined. After dispatch, the concurrency scheduler immediately attempts to start the retried entry (it should check for pending entries and fill available slots).
- [x] T015 [US3] Wire the Retry button in `features/device-upload/components/FileCard.tsx`: accept `onRetry?: (id: string) => void` prop. In `status === 'error'` state, render the Retry button enabled (remove the disabled placeholder from T006) and call `onRetry(entry.id)` on click. Pass `retryEntry` from `useBatchUpload` down through `BatchGrid` → `FileCard` in `pages/DeviceUploadPage.tsx`.

**Checkpoint**: A failed card's Retry button re-triggers upload for that single file. Other cards are unaffected.

---

## Phase 6: User Story 4 — Managing the File Queue Before Upload (Priority: P2)

**Goal**: Admin can remove individual cards, clear the entire queue, add more files to an existing queue, and is blocked from exceeding 50 files.

**Independent Test**: Select 5 files. Remove 2 via × buttons → 3 remain. Drag 2 more → 5 total. Click "Clear All" → queue empty, drop zone visible. Select 50 files → try to add 1 more → toast "Maximum 50 files per batch".

- [x] T016 [US4] Wire the "Clear All" button in `features/device-upload/components/BatchGrid.tsx`: call `onClearAll()` prop (dispatches `CLEAR_ALL` in `useBatchUpload`). Disable the button while `hasUploadsInProgress` (pass as prop).
- [x] T017 [US4] Wire the individual card remove (×) in `features/device-upload/components/FileCard.tsx` → `BatchGrid` → `pages/DeviceUploadPage.tsx`: `onRemove(id)` dispatches `REMOVE_FILE` action. Disable remove buttons while `entry.status === 'uploading'` to prevent mid-upload removal.
- [x] T018 [US4] Implement append mode and 50-file cap in `useBatchUpload.ts` `ADD_FILES` action: when current `entries.length` is already at 50, show toast `t('upload.batch.maxFiles')` and reject all incoming files. When current count + incoming would exceed 50, accept only up to the limit and show the toast for the excess. Update `DropZone.tsx` so calling `onFilesAdded` appends to the existing queue (already handled by `ADD_FILES` — confirm DropZone does not reset the queue on re-drop).
- [x] T019 [P] [US4] Wire the "Add More" button in `features/device-upload/components/BatchGrid.tsx`: accept `addMoreRef: React.RefObject<HTMLInputElement>` prop or use a hidden `<input type="file" multiple>` rendered inside `BatchGrid` triggered by `onAddMore()`. On click, open the file picker; selected files are passed to `onFilesAdded` (appended to queue). Disable while `hasUploadsInProgress`.

**Checkpoint**: Full queue management works. Add, remove, clear, 50-file cap all function correctly.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Navigation guard, RTL, accessibility, and final validation.

- [x] T020 Implement navigation guard in `pages/DeviceUploadPage.tsx`: use `useEffect` to register/unregister a `window.beforeunload` handler that shows the browser confirm dialog when `hasUploadsInProgress`. Additionally use TanStack Router's `useBlocker` hook to intercept in-app navigation when `hasUploadsInProgress` is true — show a `window.confirm(t('upload.batch.navGuard'))` dialog; unblock if user confirms, stay if user cancels.
- [x] T021 [P] RTL layout verification pass: in `BatchGrid.tsx` ensure the grid and action buttons flow correctly in RTL (Tailwind `rtl:` variants if needed). In `FileCard.tsx` ensure filename truncation and progress bar direction are RTL-compatible. In `BatchProgressCounter.tsx` ensure counter text renders correctly in Arabic. Verify `pages/DeviceUploadPage.tsx` page header aligns right in RTL.
- [x] T022 [P] Accessibility pass: ensure `BatchProgressCounter` wrapper has `aria-live="polite"`, all `<UploadProgressBar>` elements have `role="progressbar"` with `aria-valuenow` and `aria-valuemax="100"`, all × remove buttons have `aria-label={t('upload.batch.remove')}`, Retry buttons have descriptive `aria-label` including filename, and the grid has `role="list"` with each card as `role="listitem"`.
- [x] T023 Run all 6 test flows from `quickstart.md` manually and confirm each passes: (1) happy path drag-and-drop, (2) file picker multi-select, (3) mixed batch, (4) per-card retry, (5) navigation guard, (6) RTL/Arabic layout.

**Checkpoint**: All quickstart flows pass. Feature is complete.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 (needs `batch.ts` types)
- **Phases 3–6 (User Stories)**: ALL depend on Phase 2 completion
- **Phase 7 (Polish)**: Depends on Phases 3–6 completion

### User Story Dependencies

- **US1 (P1)**: Starts after Phase 2. Core batch flow — provides grid, page structure, and upload orchestration that US2–US4 extend.
- **US2 (P1)**: Starts after Phase 2. Refines `FileCard` and page rendering from US1. Should be done immediately after US1.
- **US3 (P2)**: Starts after Phase 2. Adds retry to `useBatchUpload` + `FileCard`. Independent of US2.
- **US4 (P2)**: Starts after Phase 2. Wires queue management buttons. Independent of US3.

### Within Each Phase

- `[P]`-marked tasks within the same phase can run in parallel
- Non-`[P]` tasks within a phase run sequentially in listed order

### Parallel Opportunities

```bash
# Phase 2 parallel group:
T002  Add EN i18n keys
T003  Add AR i18n keys          # ← parallel with T002

# Phase 3 parallel group (after Phase 2 complete):
T006  FileCard component
T007  BatchGrid component        # ← parallel with T006
T008  BatchProgressCounter       # ← parallel with T006, T007
# Then sequentially:
T009  Rewrite DeviceUploadPage   # depends on T006, T007, T008
T010  UploadSuccessState update  # depends on T009

# Phase 5 parallel: none (T015 depends on T014)

# Phase 6 parallel group:
T016  Wire Clear All
T017  Wire Remove card           # ← parallel with T016
T018  Append mode + 50-file cap  # ← parallel with T016, T017
T019  Add More button            # ← parallel with T016-T018

# Phase 7 parallel group:
T021  RTL verification
T022  Accessibility pass         # ← parallel with T021
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete **Phase 1** (T001) — types
2. Complete **Phase 2** (T002–T005) — foundational
3. Complete **Phase 3** (T006–T010) — US1 happy path
4. **STOP AND VALIDATE**: Run quickstart.md happy-path test (steps 1–8)
5. If passing → proceed to US2

### Incremental Delivery

1. **Phase 1 + 2** → types + hook + i18n + DropZone ready
2. **Phase 3 (US1)** → working batch upload MVP
3. **Phase 4 (US2)** → mixed batch + validation badges
4. **Phase 5 (US3)** → per-card retry
5. **Phase 6 (US4)** → queue management
6. **Phase 7** → navigation guard, RTL, a11y, validation

---

## Summary

| Metric | Value |
|---|---|
| Total tasks | 23 |
| Phase 1 (Setup) | 1 |
| Phase 2 (Foundational) | 4 |
| Phase 3 (US1 — P1) | 5 |
| Phase 4 (US2 — P1) | 3 |
| Phase 5 (US3 — P2) | 2 |
| Phase 6 (US4 — P2) | 4 |
| Phase 7 (Polish) | 3 |
| Parallelizable tasks [P] | 10 |
| Backend tasks | 0 |
