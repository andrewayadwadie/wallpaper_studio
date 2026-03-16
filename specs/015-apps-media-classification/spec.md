# Feature Specification: Enhanced Apps & Media Classification

**Feature Branch**: `015-apps-media-classification`
**Created**: 2026-03-16
**Status**: Draft
**Input**: User description: "Enhance apps with additional metadata fields (about, privacy policy, terms of use, sharing links, contact email). Add category types (images, videos, image classification). Image classification categories group images by named classifications with thumbnails. Update upload flow to support both images and videos with type-specific validation and category/classification assignment."

## Clarifications

### Session 2026-03-16

- Q: What should the maximum video file size be? (Images are currently limited to 10 MB.) → A: 50 MB.
- Q: What type should existing categories (created before this feature) default to? → A: Default all existing categories to type "images".
- Q: Should app profile fields (privacy policy, terms, sharing links, contact email) be exposed via a public API for mobile apps? → A: Yes, public read-only endpoint (no authentication required).
- Q: Should audit logging (per SPEC 007 FR-019) extend to new classification destructive actions? → A: Yes, log all new destructive actions (delete classification, cascaded image deletions).

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Expanded App Profile (Priority: P1)

An admin creates or edits an app and fills in the full profile: name, description, about text, privacy policy, terms of use, Android sharing link, iPhone sharing link, and a contact/feedback email. All of these fields are persisted and visible when viewing or editing the app.

**Why this priority**: Apps are the top-level container. The new metadata fields are required on every app and are independent of category changes. This can be developed and tested without any category-type work.

**Independent Test**: Navigate to the Manage page, create a new app filling in all profile fields, save it, re-open the edit modal, and confirm every field is populated with the saved values. Edit one field, save, and verify the change persists.

**Acceptance Scenarios**:

1. **Given** the admin clicks "Add New App", **When** the modal opens, **Then** fields for name (required), description, about, privacy policy, terms of use, Android share link, iPhone share link, and contact email are all visible.
2. **Given** the admin fills in all fields with valid data and submits, **When** saved, **Then** the app is created and all fields are persisted.
3. **Given** an existing app, **When** the admin clicks edit, **Then** all profile fields are pre-populated with their current values.
4. **Given** the admin updates the privacy policy field and saves, **When** the edit modal closes, **Then** the updated value is persisted and visible on next edit.
5. **Given** the admin leaves optional fields blank, **When** saved, **Then** the app is created successfully with those fields stored as empty/null.

---

### User Story 2 — Category Types (Priority: P1)

When creating a category within an app, the admin selects one of three types: **Images**, **Videos**, or **Image Classification**. The type determines what kind of content can be added to that category and is displayed as a badge or label on the category card.

**Why this priority**: Category types are the foundation for all media-type-specific behaviour. Without types, the upload flow cannot enforce content restrictions and classification categories cannot exist.

**Independent Test**: Select an app, create three categories — one of each type. Verify each category shows its type label. Edit a category and confirm the type is displayed (type is immutable after creation). Delete a category and confirm it is removed.

**Acceptance Scenarios**:

1. **Given** the admin clicks "Add Category" for a selected app, **When** the modal opens, **Then** a type selector with options "Images", "Videos", and "Image Classification" is displayed.
2. **Given** the admin selects "Images" and provides a name, **When** saved, **Then** the category is created with type "Images" and a visible type badge.
3. **Given** the admin selects "Videos" and provides a name, **When** saved, **Then** the category is created with type "Videos" and a visible type badge.
4. **Given** the admin selects "Image Classification" and provides a name, **When** saved, **Then** the category is created with type "Image Classification" and a visible type badge.
5. **Given** a category already exists, **When** the admin edits it, **Then** the category type is displayed but cannot be changed (immutable after creation).

---

### User Story 3 — Image Classification System (Priority: P2)

Within a category of type "Image Classification", the admin can create named classifications. Each classification has a name and a thumbnail image. Images uploaded to this category are assigned to a specific classification. When viewing the category, images are grouped under their classification headings.

**Why this priority**: This builds on the category type system (P1) and provides the organizational structure unique to "Image Classification" categories. It depends on category types being implemented first.

**Independent Test**: Create a category of type "Image Classification", add two classifications (e.g., "Nature", "Abstract") each with a thumbnail, upload images assigned to each classification, and verify they are grouped correctly under their classification headings.

**Acceptance Scenarios**:

1. **Given** the admin views a category of type "Image Classification", **When** the category panel loads, **Then** a "Manage Classifications" button is visible.
2. **Given** the admin clicks "Manage Classifications", **When** the panel/modal opens, **Then** a list of existing classifications is shown with their names and thumbnails, plus an "Add Classification" button.
3. **Given** the admin clicks "Add Classification", **When** the form opens, **Then** fields for classification name (required) and thumbnail image (required) are available.
4. **Given** the admin fills in a classification name and uploads a thumbnail, **When** saved, **Then** the classification appears in the list with its name and thumbnail.
5. **Given** a classification exists, **When** the admin edits it, **Then** the name and thumbnail can be updated.
6. **Given** a classification exists, **When** the admin deletes it, **Then** a confirmation warns that all images in this classification will be permanently deleted.
7. **Given** images exist in a classification category, **When** the category is expanded, **Then** images are grouped under their classification name headings, each group preceded by the classification thumbnail and name.

---

### User Story 4 — Updated Upload Flow: Image vs Video Selection (Priority: P2)

When navigating to the upload page, the admin is first presented with a media type selector: "Images" or "Videos". This choice determines file validation rules and which categories are available for assignment.

**Why this priority**: The upload flow must be updated to support the new category types. Without this, the admin cannot upload content to typed categories. It depends on category types (P1) being in place.

**Independent Test**: Navigate to the upload page, select "Images", confirm only image-type and image-classification-type categories appear. Select "Videos", confirm only video-type categories appear. Upload a valid image to an image category, upload a valid video to a video category.

**Acceptance Scenarios**:

1. **Given** the admin navigates to the upload page, **When** the page loads, **Then** a media type selector ("Images" / "Videos") is displayed before the upload zone.
2. **Given** the admin selects "Images", **When** the upload zone activates, **Then** file validation accepts image file extensions only (JPEG, PNG, GIF, BMP, TIFF, WebP, AVIF, HEIC, SVG, ICO).
3. **Given** the admin selects "Videos", **When** the upload zone activates, **Then** file validation accepts video file extensions only (MP4, MOV, AVI, MKV, WebM, FLV, WMV).
4. **Given** the admin has selected "Images", **When** they choose an app, **Then** the category dropdown shows only categories of type "Images" or "Image Classification" for that app.
5. **Given** the admin has selected "Videos", **When** they choose an app, **Then** the category dropdown shows only categories of type "Videos" for that app.
6. **Given** the admin selects "Images" and chooses a category of type "Image Classification", **When** the category is selected, **Then** an additional "Classification" dropdown appears showing all classifications within that category.
7. **Given** the admin uploads a video file while "Videos" is selected, **When** saved, **Then** the file record is flagged with a video media type.

---

### User Story 5 — Video Upload Validation & Storage (Priority: P3)

The system validates video files by extension and MIME type on both client and server side, stores them via the configured storage provider, and persists a record with a video media type flag.

**Why this priority**: This completes the video upload pipeline. It depends on the upload flow selector (P2) and category types (P1).

**Independent Test**: Select "Videos" on the upload page, upload an MP4 file, confirm progress bar, confirm success state. Attempt to upload a non-video file while "Videos" is selected and confirm rejection.

**Acceptance Scenarios**:

1. **Given** "Videos" is selected and the admin drops an MP4 file, **When** client-side validation runs, **Then** the file is accepted and a preview placeholder (video icon or first-frame thumbnail if supported) is shown.
2. **Given** the admin drops a JPEG while "Videos" is selected, **When** client-side validation runs, **Then** the file is rejected with "Unsupported file type for video upload".
3. **Given** a valid video is uploaded, **When** the server processes it, **Then** the server validates MIME type, stores the file, and persists a record with `mediaType: "video"`.
4. **Given** a video exceeds the maximum file size, **When** client-side validation runs, **Then** the file is rejected with a "File too large" message.

---

### Edge Cases

- What happens when the admin tries to change a category's type after creation? The type field is displayed but disabled in the edit form — type is immutable after creation.
- What happens when a category of type "Images" receives a video upload? The upload flow prevents this — the category dropdown is filtered by the selected media type.
- What happens when a classification is deleted that contains images? A confirmation dialog warns the admin; on confirmation, all images in the classification are permanently deleted along with the classification.
- What happens when an "Image Classification" category has no classifications yet? The category expanded view shows an empty state message: "No classifications yet. Create one to start organizing images."
- What happens when the admin switches between "Images" and "Videos" on the upload page? The selected app and category are reset. The file preview is cleared.
- What happens when an app has no categories matching the selected media type? The category dropdown shows an empty state and the Upload button is disabled.
- What happens when a video file is corrupted or unplayable? The system does not validate video playability — it only checks extension and MIME type. Storage and record creation proceed normally.
- What happens when the contact email field contains an invalid email format? Client-side and server-side validation reject the input with an inline "Invalid email format" error.

## Requirements *(mandatory)*

### Functional Requirements

**App Profile Enhancement**

- **FR-001**: The App entity MUST support the following additional fields: about (text, optional), privacy policy (text, optional), terms of use (text, optional), Android sharing link (URL, optional), iPhone sharing link (URL, optional), and contact email (email, optional).
- **FR-002**: The app creation and edit forms MUST display all new profile fields.
- **FR-003**: URL fields (Android share link, iPhone share link) MUST be validated as valid URLs when provided.
- **FR-004**: The contact email field MUST be validated as a valid email format when provided.
- **FR-005**: All new app profile fields MUST be returned by the app detail and list endpoints.
- **FR-005a**: A public read-only endpoint (no authentication required) MUST expose app profile fields (about, privacy policy, terms of use, sharing links, contact email) so mobile apps can consume them without user login.

**Category Types**

- **FR-006**: Each category MUST have a type, selected at creation time, from: "images", "videos", or "image_classification".
- **FR-007**: Category type MUST be immutable after creation — the edit form MUST display but disable the type field.
- **FR-008**: Category type MUST be visible on the category card as a badge or label.
- **FR-009**: Category type MUST be returned by all category-related endpoints.
- **FR-009a**: All pre-existing categories (created before the `type` field exists) MUST be migrated to type "images" as the default.

**Image Classification**

- **FR-010**: Categories of type "image_classification" MUST support a list of classifications, each with a name (required, unique within the category) and a thumbnail image (required).
- **FR-011**: Admins MUST be able to create, edit, and delete classifications within an "image_classification" category.
- **FR-012**: Classification deletion MUST cascade — all images assigned to that classification are permanently deleted.
- **FR-013**: Classification deletion MUST require explicit confirmation showing the count of images that will be removed.
- **FR-014**: When viewing an "image_classification" category, images MUST be grouped under their classification headings, each group showing the classification thumbnail and name.
- **FR-014a**: All destructive classification actions (delete classification, cascaded image deletions) MUST be recorded in the audit log with actor ID, resource ID, action type, and timestamp, consistent with SPEC 007 FR-019.

**Upload Flow — Media Type Selection**

- **FR-015**: The upload page MUST present a media type selector ("Images" / "Videos") before the upload zone is active.
- **FR-016**: When "Images" is selected, file validation MUST accept only image MIME types (JPEG, PNG, GIF, BMP, TIFF, WebP, AVIF, HEIC, SVG, ICO).
- **FR-017**: When "Videos" is selected, file validation MUST accept only video MIME types (MP4, MOV, AVI, MKV, WebM, FLV, WMV).
- **FR-018**: The category dropdown MUST be filtered by the selected media type: "Images" shows categories of type "images" or "image_classification"; "Videos" shows categories of type "videos".
- **FR-019**: When a category of type "image_classification" is selected during image upload, an additional classification dropdown MUST appear for assigning the image to a specific classification.
- **FR-020**: Switching the media type selector MUST reset the app selection, category selection, and clear any selected file.

**Upload — Video Support**

- **FR-021**: Video files MUST be validated for MIME type and file size on both client and server.
- **FR-022**: Uploaded video records MUST be persisted with a `mediaType` field set to "video" to distinguish them from image records.
- **FR-023**: The maximum file size for video uploads MUST be 50 MB, configurable separately from image uploads (which remain at 10 MB).

**Upload — Classification Assignment**

- **FR-024**: When uploading an image to an "image_classification" category, the admin MUST select a classification from the dropdown — the upload button MUST be disabled until a classification is selected.
- **FR-025**: The uploaded image record MUST store the classification ID as a foreign key.

**Localization & Access**

- **FR-026**: All new UI labels, form fields, buttons, error messages, category type badges, and classification-related strings MUST be available in English and Arabic via the existing i18n system.
- **FR-027**: All new pages and panels MUST render correctly in RTL layout when Arabic is the active language.
- **FR-028**: All new endpoints MUST be protected by the existing `verifyToken` middleware (admin authentication required).

### Key Entities

- **App** *(extended)*: Existing app entity gains six new optional fields: about (long text), privacyPolicy (long text), termsOfUse (long text), androidShareLink (URL string), iphoneShareLink (URL string), contactEmail (email string).
- **Category** *(extended)*: Existing category entity gains a `type` field with three possible values: "images", "videos", or "image_classification". Type is set at creation and is immutable.
- **Classification** *(new)*: A named grouping within an "image_classification" category. Has a name (unique within its category), a thumbnail image URL, and belongs to exactly one category. Contains zero or more image assignments.
- **UploadedImage / UploadedMedia** *(extended)*: Existing upload record gains a `mediaType` field ("image" or "video") and an optional `classificationId` foreign key linking to a Classification.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admins can fill in all app profile fields (about, privacy policy, terms of use, share links, contact email) and save successfully in under 90 seconds.
- **SC-002**: Admins can create categories of each type (images, videos, image classification) and the type badge is visible immediately — 100% of categories display their type.
- **SC-003**: Admins can create, edit, and delete classifications within an "image_classification" category in under 60 seconds per operation.
- **SC-004**: Images uploaded to an "image_classification" category are grouped under the correct classification heading 100% of the time.
- **SC-005**: The upload page correctly filters categories by selected media type — 0 mismatched categories appear in the dropdown.
- **SC-006**: Video uploads are persisted with a "video" media type flag — 100% of video records are correctly flagged.
- **SC-007**: Client-side validation rejects mismatched file types (e.g., video file when "Images" selected) within 200 ms, with zero network requests sent.
- **SC-008**: All new UI strings render correctly in both English (LTR) and Arabic (RTL) with no untranslated keys visible.
- **SC-009**: Classification deletion confirmation accurately displays the image count 100% of the time.

## Assumptions

- The existing `App` and `Category` data models from SPEC 007 are extended with new fields — no breaking changes to existing functionality. Pre-existing categories are migrated to type "images" by default.
- Category type is immutable after creation to prevent data integrity issues (e.g., an "images" category with video content).
- Classification names are unique within their parent category but may duplicate across different categories.
- Classification thumbnails are uploaded and stored via the same storage provider used for other images (Cloudinary in production).
- The maximum file size for images remains 10 MB (from SPEC 008).
- Video preview in the upload zone shows a placeholder icon (video file icon) rather than an actual video player or frame extraction — frame extraction is out of scope.
- The `UploadedImage` table from SPEC 008 is extended with `mediaType` and `classificationId` fields rather than creating a separate table for videos. Pre-existing upload records default to `mediaType: "image"`.
- Batch upload (SPEC 012) continues to work for images; batch video upload is out of scope for this feature.
- The video file size limit is 50 MB (confirmed).
- Drag-and-drop reordering of classifications is not included — classifications are displayed in creation order.
- The "about", "privacy policy", and "terms of use" fields are stored as plain text. Rich text editing is out of scope.
