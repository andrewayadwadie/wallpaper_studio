# Feature Specification: Device Image Upload

**Feature Branch**: `008-device-image-upload`
**Created**: 2026-03-11
**Status**: Draft
**Input**: User description: "Add a device image upload page to the existing dashboard (frontend + backend). Allow admin users to upload images directly from their local device, then assign them to a mobile app and category. Supports drag-and-drop and file picker."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Upload an Image via Drag-and-Drop (Priority: P1)

An admin drags an image file from their local device onto the upload zone. The system immediately validates the file (type and size), shows a preview, then presents the assignment form (app selector, category selector, top-rated toggle). The admin fills in the form and submits. A progress bar reflects upload progress in real time. On success, the admin sees a confirmation with the uploaded image and options to view it in the app or upload another.

**Why this priority**: This is the primary interaction. Without the upload flow, the page has no value. All other stories depend on this working end-to-end.

**Independent Test**: Open the upload page, drag a JPEG under 10 MB onto the drop zone, confirm preview appears, select an app and category, submit, confirm image appears in the assigned category in the Manage Apps page.

**Acceptance Scenarios**:

1. **Given** the admin is on the upload page, **When** they drag a valid image file onto the drop zone, **Then** the drop zone border changes color (drag-over visual feedback), a preview of the image appears, and the assignment form is revealed.
2. **Given** the file preview and form are shown, **When** the admin selects an app, **Then** the category dropdown is populated with that app's categories only.
3. **Given** the form is complete, **When** the admin clicks Upload, **Then** a progress bar advances from 0% to 100% reflecting real network upload progress.
4. **Given** the upload completes, **When** the server confirms success, **Then** the success state is shown with the uploaded image thumbnail, a "View in App" link, and an "Upload Another" button.

---

### User Story 2 — Upload an Image via File Picker (Priority: P1)

An admin clicks the "Browse files" area of the upload zone. The operating-system file picker opens. The admin selects a supported image file. From this point the experience is identical to drag-and-drop: preview, form, progress, success/error.

**Why this priority**: File picker is a mandatory fallback for users who cannot or prefer not to use drag-and-drop (touch devices, keyboard-only users, etc.). Both entry points must work for the feature to be complete.

**Independent Test**: Open the upload page, click the upload zone, pick a PNG from the file picker, confirm preview appears, complete form, submit, confirm success state.

**Acceptance Scenarios**:

1. **Given** the admin is on the upload page, **When** they click anywhere in the upload zone, **Then** the OS file picker opens filtered to accepted image types.
2. **Given** the admin selects a file in the picker, **When** the dialog closes, **Then** a preview of the selected image is shown and the assignment form appears.
3. **Given** the admin selects a file larger than 10 MB, **When** the dialog closes, **Then** an error message "File too large (max 10 MB)" is shown immediately, no network request is made, and the form is not revealed.
4. **Given** the admin selects a non-image file, **When** the dialog closes, **Then** an error message "Unsupported file type" is shown immediately, no network request is made.

---

### User Story 3 — Error Handling and Recovery (Priority: P2)

An admin encounters an error during upload (network failure, server rejection, unsupported type, file too large). The system shows a clear, descriptive error message and lets the admin retry or pick a different file without refreshing the page.

**Why this priority**: Errors are inevitable. Graceful recovery prevents lost work and keeps the admin in flow. The upload experience is unusable without it.

**Independent Test**: Attempt to drop a 15 MB file — confirm "File too large" message. Attempt to drop a `.pdf` — confirm "Unsupported file type" message. Simulate a server error — confirm "Upload failed" message with a Retry button.

**Acceptance Scenarios**:

1. **Given** the admin drops or selects a file exceeding 10 MB, **When** the file is processed client-side, **Then** an error message appears immediately, no upload is attempted, and the admin can pick a new file.
2. **Given** the admin drops or selects a file of unsupported MIME type, **When** the file is processed client-side, **Then** an error message "Unsupported file type" appears, no upload is attempted.
3. **Given** a network or server error occurs mid-upload, **When** the error is received, **Then** the progress bar disappears, an error message with a Retry button is shown, and the form retains its values.
4. **Given** the server rejects the upload (e.g., category not found), **When** the error response arrives, **Then** a descriptive error message is shown and the admin can correct and resubmit.

---

### User Story 4 — RTL / Localization (Priority: P2)

An Arabic-speaking admin switches the dashboard to Arabic. The upload page renders in RTL layout: labels, error messages, buttons, and the drop zone text are all in Arabic. All interactive elements remain fully functional.

**Why this priority**: The project is explicitly bilingual (EN + AR). RTL correctness is a stated requirement and affects all users who set Arabic as their language.

**Independent Test**: Switch dashboard language to Arabic, navigate to the upload page, confirm all visible strings are in Arabic, confirm layout is mirrored (RTL), confirm drag-and-drop and form submission still work.

**Acceptance Scenarios**:

1. **Given** the dashboard language is Arabic, **When** the admin navigates to the upload page, **Then** all labels, instructions, button text, and error messages are displayed in Arabic.
2. **Given** Arabic is active, **When** the page renders, **Then** the layout direction is RTL — form labels align right, icons and progress bar flow right-to-left.
3. **Given** Arabic is active, **When** the admin completes an upload, **Then** the success state also displays in Arabic.

---

### Edge Cases

- What happens when the admin drops multiple files at once? → Only the first file is accepted; remaining files are ignored and a hint is shown ("Only one file at a time").
- What happens when the admin switches the selected app while a category is already chosen? → The category selection is reset to empty.
- What happens when an app has no categories? → The category dropdown shows an empty state message and the Upload button is disabled until a category exists.
- What happens when the image file is valid but the selected category is deleted between form load and submission? → The server returns a 404/422; the frontend shows "Upload failed — category not found, please reselect."
- What happens when the upload is in progress and the admin navigates away? → The upload is abandoned; no partial record is created in the database.
- What happens when storage is unavailable (Cloudinary/S3 down)? → The server returns a 503; the frontend shows "Upload service temporarily unavailable, please try again later."

---

## Requirements *(mandatory)*

### Functional Requirements

**Upload Zone**

- **FR-001**: The upload page MUST provide a drag-and-drop zone that accepts dragged image files.
- **FR-002**: The upload zone MUST visually change its border/background on drag-over to indicate it is an active drop target.
- **FR-003**: The upload zone MUST provide a "click to browse" fallback that opens the OS file picker.
- **FR-004**: The file picker MUST be pre-filtered to accepted image MIME types: `image/jpeg`, `image/png`, `image/gif`, `image/bmp`, `image/tiff`, `image/webp`, `image/avif`, `image/heic`, `image/svg+xml`, `image/x-icon`.
- **FR-005**: The system MUST validate file type client-side immediately after file selection, before any network request.
- **FR-006**: The system MUST validate file size client-side (max 10 MB) immediately after file selection, before any network request.
- **FR-007**: After a valid file is selected, the system MUST display an image preview.
- **FR-008**: Only one file at a time is accepted; if multiple files are dropped, only the first is processed.

**Assignment Form**

- **FR-009**: After a valid file is selected, an assignment form MUST appear containing: App selector, Category selector, and "Add to Top Rated" checkbox.
- **FR-010**: The App selector MUST be populated by fetching the list of all apps from the backend.
- **FR-011**: The Category selector MUST be populated by fetching categories for the selected app only; it MUST reset when the app selection changes.
- **FR-012**: The Category selector MUST be disabled until an app is selected.
- **FR-013**: The Upload button MUST be disabled until a file, app, and category are all selected.

**Upload & Progress**

- **FR-014**: The upload MUST be submitted as `multipart/form-data` containing the image file, appId, categoryId, and isTopRated.
- **FR-015**: A progress bar MUST be shown during upload, reflecting actual transfer progress (0–100%).
- **FR-016**: The backend MUST validate file MIME type and size server-side, independent of client-side validation.
- **FR-017**: The backend MUST store the uploaded file to the configured storage provider (local filesystem in development, cloud storage in production), controlled by an environment variable.
- **FR-018**: On successful upload, the backend MUST persist a new `UploadedImage` record with fields: id, userId, categoryId, storageUrl, thumbUrl, mimeType, sizeBytes, isTopRated, source ("upload"), createdAt. This is a dedicated table, separate from `ImageAssignment`.
- **FR-019**: On successful upload, the backend MUST return the image record's id, public URL, and metadata.

**Success & Error States**

- **FR-020**: After a successful upload, the system MUST display the uploaded image thumbnail, a "View in App" action (navigates to `/dashboard/manage`, no filtering), and an "Upload Another" action.
- **FR-021**: "Upload Another" MUST reset the page to its initial state (empty upload zone).
- **FR-022**: All error states (file too large, wrong type, upload failed) MUST display a descriptive, user-friendly message.
- **FR-023**: After a client-side error, the admin MUST be able to select a new file without refreshing the page.
- **FR-024**: After a server-side error, the form MUST retain its values so the admin can retry without re-entering data.

**Navigation & Localization**

- **FR-025**: The upload page MUST be accessible from the dashboard sidebar under a localized label ("Upload" in English, "رفع ملف" in Arabic).
- **FR-026**: All visible strings on the upload page MUST be available in both English and Arabic via the existing i18n system.
- **FR-027**: The upload page MUST render in RTL layout when Arabic is the active language.
- **FR-028**: The backend endpoint MUST be protected by the existing `verifyToken` middleware (admin authentication required).
- **FR-029**: The upload endpoint relies on the existing global rate limit (100 req/min/IP). No additional upload-specific rate limit is required.

### Key Entities

- **UploadedImage** *(new table)*: Represents an image uploaded from a local device. Key attributes: id (UUID), userId (uploader), categoryId (FK → Category), storageUrl (public URL), thumbUrl, mimeType, sizeBytes, isTopRated (boolean), source (fixed: "upload"), createdAt. Does **not** extend `ImageAssignment`; is its own first-class entity.
- **StorageProvider**: Abstraction over the file storage backend. Selectable via environment configuration between local filesystem (development) and cloud storage (Cloudinary or S3, production). Exposes a uniform store/delete interface.

## Clarifications

### Session 2026-03-11

- Q: Should uploaded images extend the existing `ImageAssignment` table or use a new dedicated model? → A: New `UploadedImage` table — mirrors the `GeneratedImage` pattern, keeps `ImageAssignment` clean, no risk to existing data. Manage Apps query updated to merge both sources.
- Q: Where does "View in App" link navigate — plain `/dashboard/manage`, deep-linked with `?appId=`, or open image URL directly? → A: Plain `/dashboard/manage` with no query params. Admin locates the image manually. No deep-link work required on the Manage page.
- Q: Should the upload endpoint have a stricter per-user rate limit beyond the global limiter? → A: No — rely on the existing global rate limit (100 req/min/IP). Admin-only access sufficiently reduces abuse risk.

---

## Assumptions

- The existing `App` and `Category` data models from SPEC 007 are used as-is; no schema changes are needed for app/category relationships.
- A new `UploadedImage` model (table) is created to store device-uploaded images — parallel to `GeneratedImage`. It does NOT extend or modify `ImageAssignment`. Fields: id, userId (uploader), categoryId, storageUrl, thumbUrl, mimeType, sizeBytes, isTopRated, source ("upload"), createdAt. The Manage Apps image query is updated to union results from both `ImageAssignment` and `UploadedImage` for a given category.
- "View in App" navigates to `/dashboard/manage` (no query-param filtering). The admin locates the uploaded image by selecting their app manually. Deep-link filtering is explicitly out of scope for this feature.
- Thumbnail URL equals the main image URL for now; a separate thumbnail generation step is out of scope.
- Only one image can be uploaded per submission; batch upload is out of scope.
- The admin must be authenticated; no public upload endpoint is required.
- Cloudinary is the default cloud storage provider in production (already integrated in the project for AI images).
- HEIC files: browser preview may not be supported natively; the system shows a placeholder icon for preview but still uploads the file if otherwise valid.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An admin can select a valid image (via drag-and-drop or file picker), complete the assignment form, and see the success state in under 30 seconds on a standard broadband connection.
- **SC-002**: Client-side validation (type and size) completes and shows an error message within 200 ms of file selection, with zero network requests sent for invalid files.
- **SC-003**: The upload progress bar reflects actual transfer progress — it must reach 100% only when the server has received the complete file.
- **SC-004**: After a successful upload, the image is retrievable in the Manage Apps page under the assigned app and category within 5 seconds.
- **SC-005**: All visible strings render correctly in both English (LTR) and Arabic (RTL) with no untranslated keys visible to the user.
- **SC-006**: The upload page is fully operable using keyboard navigation alone (tab order, focus states, enter-to-submit).
- **SC-007**: Server-side validation independently rejects files exceeding 10 MB or with disallowed MIME types, returning a descriptive error response even if client-side validation is bypassed.
