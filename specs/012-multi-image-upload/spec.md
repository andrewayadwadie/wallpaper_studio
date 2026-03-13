# Feature Specification: Multi-Image Upload

**Feature Branch**: `012-multi-image-upload`
**Created**: 2026-03-13
**Status**: Draft
**Based on**: SPEC 008 — Device Image Upload (extends single-file upload to support multiple files)

## Overview

Extend the existing device image upload page to allow admins to select and upload multiple image files in a single session. Each file is validated individually, previewed in a grid, and assigned to the same app and category before submission. Files upload via a bounded concurrency pool (maximum 5 simultaneous uploads); remaining files queue and begin as slots free up, with per-file progress tracking. This builds directly on the working single-image upload feature.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Select and Upload Multiple Images at Once (Priority: P1)

An admin navigates to the upload page. They drag multiple image files onto the drop zone, or use the file picker to select multiple files at once. The page shows a thumbnail grid — one card per file — each displaying the image preview and an individual validation status. The admin selects the target app and category (shared across all files), then submits. All valid files upload concurrently; each card shows its own progress bar. When all uploads finish, a summary screen shows how many succeeded and how many failed.

**Why this priority**: This is the core deliverable. Without multi-file selection and batch upload, the feature has no value over the existing single-upload flow.

**Independent Test**: On the upload page, drag 3 valid JPEG files onto the drop zone. Confirm 3 preview cards appear. Select an app and category. Click Upload. Confirm 3 progress bars advance independently. Confirm all 3 images appear under the assigned category in Manage Apps.

**Acceptance Scenarios**:

1. **Given** the admin is on the upload page, **When** they drag 3 image files onto the drop zone, **Then** 3 preview cards appear in a responsive grid, each showing the image thumbnail and filename.
2. **Given** multiple files are selected, **When** the admin selects an app and category, **Then** the assignment applies to all files in the batch.
3. **Given** the form is complete, **When** the admin clicks Upload, **Then** all files begin uploading concurrently and each card shows an independent progress bar.
4. **Given** all uploads complete successfully, **When** the summary screen appears, **Then** it shows the count of successful uploads, thumbnails of all uploaded images, and "Upload Another Batch" / "Go to Manage Apps" actions.

---

### User Story 2 — Mixed Batch: Valid and Invalid Files (Priority: P1)

An admin drops a batch that includes both valid images and invalid files (wrong type, too large). Invalid files are flagged immediately in their preview card with a clear error label. Valid files remain ready for upload. The admin can remove invalid cards before uploading. Only valid files are submitted.

**Why this priority**: Batch selections will inevitably contain invalid files. The system must never silently skip or block the entire batch due to a single bad file.

**Independent Test**: Drop 2 valid JPEGs and 1 oversized PNG (> 10 MB) at the same time. Confirm the oversized card shows an error badge "File too large". Confirm the 2 valid cards show previews. Click Upload — confirm only the 2 valid files are submitted and succeed.

**Acceptance Scenarios**:

1. **Given** the admin drops a batch containing a file exceeding 10 MB, **When** files are processed, **Then** that file's card displays an error badge "File too large (max 10 MB)" and is excluded from the upload set.
2. **Given** the admin drops a batch containing an unsupported file type, **When** files are processed, **Then** that card displays "Unsupported file type" and is excluded from the upload.
3. **Given** invalid cards are present, **When** the admin clicks Upload, **Then** only the valid files are submitted; invalid cards remain visible for review.
4. **Given** the admin clicks the remove (×) icon on any card, **When** the card is removed, **Then** it is deleted from the grid and excluded from the upload.

---

### User Story 3 — Per-File Upload Error Handling (Priority: P2)

During upload, one or more files may fail due to a server-side error (storage unavailable, category deleted, etc.). Failed cards turn to an error state with a Retry button while successfully uploaded cards show a success state. The admin can retry failed files individually without re-uploading successful ones.

**Why this priority**: Network and server errors will happen. Partial batch failures should not force the admin to re-upload everything.

**Independent Test**: Simulate a server error on one of three files mid-upload. Confirm the failed card shows an error state with Retry. Confirm the other two cards show success. Click Retry on the failed card — confirm it re-uploads independently.

**Acceptance Scenarios**:

1. **Given** one file fails during upload, **When** the error is received, **Then** that card transitions to an error state showing the error message and a Retry button; other cards are unaffected.
2. **Given** a card is in the error state, **When** the admin clicks Retry, **Then** only that single file is re-uploaded with its own progress bar.
3. **Given** all files are either in success or error state, **When** the admin clicks "Upload Another Batch", **Then** the page resets to its initial empty state.
4. **Given** the server rejects a file for an invalid category, **When** the error arrives, **Then** the error card shows "Upload failed — category not found" and the assignment form stays populated for correction.

---

### User Story 4 — Managing the File Queue Before Upload (Priority: P2)

Before submitting, the admin can review and manage the queued files: remove individual files, or clear the entire batch and start over. Adding new files to an existing queue is also supported.

**Why this priority**: Admins making large batch selections need the ability to curate the queue before committing bandwidth and storage.

**Independent Test**: Select 5 files. Remove 2 via their × buttons. Add 1 more via drag-and-drop. Confirm the queue shows 4 files. Click "Clear All" — confirm the queue is empty.

**Acceptance Scenarios**:

1. **Given** files are queued, **When** the admin clicks × on a card, **Then** that card is removed from the queue and the remaining cards re-flow.
2. **Given** files are queued, **When** the admin drags additional files onto the drop zone, **Then** the new files are appended to the existing queue.
3. **Given** files are queued, **When** the admin clicks "Clear All", **Then** all cards are removed and the drop zone is shown again.
4. **Given** the queue has 50 files (maximum), **When** the admin tries to add more, **Then** a message "Maximum 50 files per batch" is shown and excess files are ignored.

---

### Edge Cases

- What happens when all files in the batch are invalid? → The Upload button is disabled; an informational message "No valid files to upload" is shown.
- What happens when the admin changes the app selection mid-queue? → The category selection resets; all queued files remain; the new assignment will apply at upload time.
- What happens when an app has no categories? → The category dropdown shows "No categories available" and the Upload button is disabled.
- What happens when the admin navigates away mid-upload? → In-progress uploads are abandoned; no partial records are created. A confirmation dialog warns "Uploads in progress — are you sure you want to leave?"
- What happens when the same file is added twice? → The duplicate is silently ignored (detected by filename + size fingerprint); a toast message "Duplicate file skipped" is shown.
- What happens when one file in the batch is a duplicate of an already-uploaded image (server returns 409)? → That card shows "Already uploaded" error state; the rest of the batch is unaffected.

---

## Requirements *(mandatory)*

### Functional Requirements

**Multi-File Selection**

- **FR-001**: The upload zone MUST accept multiple files dropped simultaneously via drag-and-drop.
- **FR-002**: The file picker MUST allow selecting multiple files at once (native `multiple` attribute).
- **FR-003**: Additional files MUST be addable to an existing queue by dragging onto the drop zone again or clicking "Add More".
- **FR-004**: The system MUST enforce a maximum queue size of 50 files per batch; files exceeding this limit are silently ignored and a message is shown.
- **FR-005**: Duplicate files (same filename + size) MUST be detected and ignored with a "Duplicate file skipped" notification.

**File Validation (per file)**

- **FR-006**: Each file MUST be validated individually for type and size client-side immediately after selection.
- **FR-007**: Invalid files MUST display an error badge on their preview card; they MUST NOT be excluded from the grid (admin must see them).
- **FR-008**: Invalid files MUST be excluded from the upload submission automatically.
- **FR-009**: The admin MAY remove any card (valid or invalid) before uploading.
- **FR-010**: Accepted MIME types are identical to SPEC 008: `image/jpeg`, `image/png`, `image/gif`, `image/bmp`, `image/tiff`, `image/webp`, `image/avif`, `image/heic`, `image/svg+xml`, `image/x-icon`.
- **FR-011**: Maximum file size per file: 10 MB (unchanged from SPEC 008).

**Preview Grid**

- **FR-012**: All selected files MUST be displayed as cards in a responsive grid (minimum 2 columns on tablet, 3+ on desktop).
- **FR-013**: Each card MUST show: image thumbnail (or placeholder for unsupported preview types), filename, file size, validation status (valid / error badge), and a remove (×) button.
- **FR-014**: A "Clear All" button MUST be present when the queue is non-empty.

**Assignment Form**

- **FR-015**: A single shared App + Category assignment form applies to all files in the batch (unchanged from SPEC 008 UI).
- **FR-016**: The Upload button MUST be disabled unless at least one valid file is queued AND an app and category are selected.
- **FR-017**: If all queued files are invalid, the Upload button MUST remain disabled and a message "No valid files to upload" MUST be shown.

**Concurrent Upload**

- **FR-018**: Valid files MUST be uploaded via a bounded concurrency pool of maximum **5 simultaneous uploads**. Remaining files queue and begin uploading as slots become available, preventing rate-limit exhaustion and keeping browser connection pools stable.
- **FR-019**: Each file card MUST display its own independent progress bar during upload (0–100%).
- **FR-020**: Each card MUST independently transition to a success or error state upon completion.
- **FR-021**: The Upload button MUST be disabled while any file is in progress.
- **FR-021a**: During upload, a top-level status counter MUST be shown above the grid: "X of Y uploading… Z complete" — updating in real time as cards resolve.
- **FR-022**: The server endpoint MUST handle individual file uploads (one file per request, called concurrently); no multipart batch endpoint is required.

**Success & Error States (per card)**

- **FR-023**: On individual file success, the card MUST show a success overlay (checkmark, "Uploaded") with the image thumbnail.
- **FR-024**: On individual file failure, the card MUST show an error state with the error message and a Retry button.
- **FR-025**: Retry MUST re-upload only that single file without affecting other cards.
- **FR-026**: Once all cards are resolved (success or final error), a summary banner MUST appear: "X of Y files uploaded successfully".
- **FR-027**: "Upload Another Batch" MUST reset the page to its initial empty state.
- **FR-028**: "Go to Manage Apps" MUST navigate to `/dashboard/manage`.

**Navigation Guard**

- **FR-029**: If uploads are in progress when the admin attempts to navigate away, a confirmation dialog MUST appear: "Uploads in progress — leaving will cancel them. Continue?"

**Localization**

- **FR-030**: All new UI strings (labels, errors, buttons, summary messages) MUST be available in English and Arabic via the existing i18n system.
- **FR-031**: The preview grid and form MUST render correctly in RTL layout when Arabic is active.

**Backend**

- **FR-032**: The existing single-file upload endpoint from SPEC 008 MUST remain unchanged and fully functional.
- **FR-033**: The backend MUST validate file type and size server-side per file, independent of client-side validation.
- **FR-034**: The backend MUST be protected by the existing `verifyToken` middleware.

### Key Entities

- **UploadedImage** *(existing from SPEC 008)*: One record created per successfully uploaded file. Fields are unchanged: id, userId, categoryId, storageUrl, thumbUrl, mimeType, sizeBytes, isTopRated, source ("upload"), createdAt.
- **BatchUploadSession** *(client-side only, no DB record)*: Transient in-memory structure tracking the queue of files with their validation status, upload state (idle / uploading / success / error), and progress percentage. Not persisted.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An admin can select, validate, and upload a batch of 10 valid images (each ≤ 5 MB) and see all 10 in the success state within 60 seconds on a standard broadband connection.
- **SC-002**: Client-side validation for each file completes and error badges appear within 300 ms of file selection, with zero network requests sent for invalid files.
- **SC-003**: Uploads proceed via a bounded pool of 5 simultaneous files; total batch upload time for 10 files (each ≤ 5 MB) is less than 3× the time it would take to upload a single file of the same average size.
- **SC-004**: When one file in a batch fails, 100% of the remaining valid files are unaffected and complete successfully.
- **SC-005**: After a successful batch upload, all uploaded images are retrievable in Manage Apps under the correct app and category within 5 seconds.
- **SC-006**: All visible strings (labels, errors, progress text, summary) render correctly in both English (LTR) and Arabic (RTL) with no untranslated keys.
- **SC-007**: The page handles a batch of 50 files without UI degradation (no freezing, no layout overflow, responsive grid remains stable).

---

## Assumptions

- The single-file upload backend endpoint from SPEC 008 is reused as-is; the frontend calls it once per file in the batch concurrently. No new batch API endpoint is required.
- The `isTopRated` flag is shared across all files in the batch (one toggle for the entire batch). Per-file top-rated configuration is out of scope.
- Thumbnail URL equals the main image URL (unchanged from SPEC 008 assumption); thumbnail generation is out of scope.
- HEIC files: browser preview may not be supported; a placeholder icon is shown on the card preview but the file is still accepted and uploaded if otherwise valid.
- The maximum batch size of 50 files is a soft cap enforced client-side for UX reasons. The backend has no awareness of batch size.
- Deduplication is client-side only (filename + size fingerprint). No server-side duplicate detection is added.
- The existing global rate limit (100 req/min/IP) applies per request. The bounded concurrency pool (max 5 simultaneous) prevents large batches from exhausting this limit.

---

## Clarifications

### Session 2026-03-13

- Q: Should all valid files upload simultaneously (unbounded) or via a bounded concurrency pool? → A: Bounded pool — maximum 5 simultaneous uploads; remaining files queue and begin as slots free up.
- Q: Should there be an aggregate progress indicator during upload in addition to per-card bars? → A: Yes — show a top-level "X of Y uploading… Z complete" counter above the grid, updating in real time.
- Q: Should category assignment be shared across all files or per-file? → A: Shared — one App + Category applies to the entire batch; per-file category assignment is out of scope.

---

## Dependencies

- **SPEC 008** (Device Image Upload): The upload page, backend endpoint, and `UploadedImage` data model are prerequisites. This feature extends the frontend and reuses the backend unchanged.
- **SPEC 007** (Apps & Categories Management): App and category selectors rely on this API.
