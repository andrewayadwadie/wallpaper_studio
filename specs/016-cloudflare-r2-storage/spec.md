# Feature Specification: Replace Cloudinary with Cloudflare R2 Object Storage

**Feature Branch**: `016-cloudflare-r2-storage`
**Created**: 2026-03-17
**Status**: Draft
**Input**: User description: "Remove from whole project Cloudinary and replace it with Cloudflare R2 Object Storage"

## Clarifications

### Session 2026-03-17

- Q: How should R2 objects be made publicly accessible? → A: R2 public bucket domain — enable public access on the bucket in the Cloudflare dashboard, construct URLs from a configured `R2_PUBLIC_URL` base (e.g., `https://<bucket>.<account-id>.r2.dev`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Device Upload Uses R2 Storage (Priority: P1)

An admin uploads images or videos through the Device Upload page. The files are stored in Cloudflare R2 instead of Cloudinary. The upload experience remains identical — the admin sees progress, success confirmation, and can view the uploaded file immediately via its public URL.

**Why this priority**: Device upload is the most frequently used storage path and must work reliably for day-to-day content management.

**Independent Test**: Upload an image via the Device Upload page and verify the returned URL points to R2 storage, the image loads in the browser, and the thumbnail also resolves.

**Acceptance Scenarios**:

1. **Given** an admin on the Device Upload page, **When** they upload a JPEG image, **Then** the file is stored in R2 and the returned URL is accessible publicly
2. **Given** an admin uploading a video file, **When** the upload completes, **Then** the video is stored in R2 with the correct content type and is streamable via its URL
3. **Given** the R2 service is temporarily unavailable, **When** an upload is attempted, **Then** the system returns a clear "Storage unavailable" error and does not corrupt any data

---

### User Story 2 - AI-Generated Images Use R2 Storage (Priority: P1)

When an admin generates an AI image (via Gemini), the resulting image is uploaded to R2 instead of Cloudinary. The generated image appears in the preview, can be downloaded, and is persisted in the generation history with a working URL.

**Why this priority**: AI image generation is a core feature that stores every generated image. Equal priority to device upload since both are primary storage paths.

**Independent Test**: Generate an AI image, verify the image URL in the response points to R2, confirm the image loads in the preview and history views.

**Acceptance Scenarios**:

1. **Given** an admin generating an AI image, **When** generation succeeds, **Then** the image is uploaded to R2 and the stored URL is publicly accessible
2. **Given** a cached AI generation result, **When** the same prompt is repeated, **Then** the cached R2 URL is returned and still resolves correctly
3. **Given** the generation history page, **When** viewing past generations, **Then** all image URLs (old Cloudinary and new R2) continue to load

---

### User Story 3 - Classification Thumbnails Use R2 Storage (Priority: P2)

When an admin creates or updates a classification, the thumbnail image is stored in R2. Classification list views display thumbnails from R2 URLs.

**Why this priority**: Classifications are a secondary feature used less frequently than direct uploads or AI generation. Still essential for complete migration.

**Independent Test**: Create a classification with a thumbnail, verify the thumbnail URL points to R2 and displays correctly in the classification list.

**Acceptance Scenarios**:

1. **Given** an admin creating a classification, **When** they attach a thumbnail image, **Then** the thumbnail is stored in R2 and the URL is saved to the database
2. **Given** an existing classification, **When** the admin updates the thumbnail, **Then** the new thumbnail is stored in R2 and replaces the old URL in the database

---

### User Story 4 - Environment Configuration for R2 (Priority: P1)

A developer setting up the project configures R2 credentials via environment variables. The system validates all required R2 settings at startup and fails fast with a clear message if any are missing.

**Why this priority**: Without proper configuration, no storage operations work. This is foundational.

**Independent Test**: Start the backend with valid R2 credentials and verify the health check passes. Start with missing credentials and verify a clear error message appears.

**Acceptance Scenarios**:

1. **Given** a fresh project setup, **When** the developer sets R2 environment variables and starts the backend, **Then** the server starts successfully and can store files
2. **Given** missing R2 credentials, **When** the backend starts, **Then** it fails with a descriptive error identifying which R2 configuration is missing
3. **Given** the `.env.example` file, **When** a developer reads it, **Then** all R2 configuration fields are documented with descriptions

---

### User Story 5 - Remove All Cloudinary Dependencies (Priority: P2)

All Cloudinary-specific code, configuration, environment variables, and npm packages are completely removed from the project. No Cloudinary references remain in the active codebase (excluding historical spec documents).

**Why this priority**: Clean removal prevents confusion and reduces bundle size, but functionally R2 must work first.

**Independent Test**: Search the entire codebase for "cloudinary" (case-insensitive) and confirm zero matches in source code, configuration, and package files.

**Acceptance Scenarios**:

1. **Given** the project codebase, **When** searching for "cloudinary" references, **Then** no matches exist in source code, env config, or package.json
2. **Given** the backend `node_modules`, **When** checking installed packages, **Then** the `cloudinary` npm package is not present

---

### Edge Cases

- What happens when uploading a file larger than R2's per-object limit? R2 supports objects up to 5 TB, so the existing 10 MB (image) and 50 MB (video) limits remain well within bounds.
- How does the system handle R2 bucket not existing? The system should validate bucket access at startup or on first upload and return a clear error.
- What about existing URLs stored in the database that point to Cloudinary? Existing Cloudinary URLs in the database remain unchanged — they continue to work as long as the Cloudinary account exists. No data migration of existing URLs is performed.
- What happens if the R2 public access domain is not configured? Uploads will succeed but URLs won't resolve publicly. The system uses the configured `R2_PUBLIC_URL` base (public bucket domain) for constructing accessible URLs; this value is validated at startup.
- How are file name collisions handled? Each upload uses a UUID-based key, making collisions virtually impossible.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST store all new file uploads (device uploads, AI-generated images, classification thumbnails) in Cloudflare R2
- **FR-002**: System MUST use the S3-compatible API (via AWS SDK) to interact with R2, using the provided S3 API endpoint
- **FR-003**: System MUST generate publicly accessible URLs for all stored objects by combining the configured `R2_PUBLIC_URL` base with the object key (public bucket access enabled in Cloudflare dashboard)
- **FR-004**: System MUST organize stored objects with logical path prefixes (e.g., `uploads/`, `generated/`, `classifications/`)
- **FR-005**: System MUST validate R2 configuration (account ID, access key, secret key, bucket name, public URL base) at startup via Zod schema — the public URL base is the R2 public bucket domain (e.g., `https://<bucket>.<account-id>.r2.dev`)
- **FR-006**: System MUST remove all Cloudinary npm packages, configuration, and code from the project
- **FR-007**: System MUST update the `STORAGE_PROVIDER` environment variable to support `r2` instead of `cloudinary`
- **FR-008**: System MUST preserve the existing `local` storage provider option for development without R2
- **FR-009**: System MUST set appropriate `Content-Type` headers on uploaded objects based on the file's MIME type
- **FR-010**: System MUST return the same `StorageResult` interface (`storageUrl`, `thumbUrl`, `publicId`) to maintain backward compatibility with existing code
- **FR-011**: System MUST rename the `cloudinaryUrl` and `cloudinaryId` database fields to storage-agnostic names (e.g., `storageUrl`, `storageId`) via a database migration
- **FR-012**: System MUST update all frontend references from `cloudinaryUrl` to the new field name
- **FR-013**: System MUST update all backend references (services, repositories, API responses) from Cloudinary-specific names to storage-agnostic names
- **FR-014**: System MUST preserve all existing file validation rules (MIME type checks, size limits) unchanged
- **FR-015**: System MUST handle R2 upload failures gracefully with a user-friendly error message and appropriate HTTP status code (503)
- **FR-016**: System MUST update the `.env.example` file with all new R2 environment variables and remove Cloudinary variables

### Key Entities

- **StoredObject**: Represents a file in R2 — has a key (path), bucket, content type, size, and a publicly accessible URL
- **GeneratedImage**: Database record for AI-generated images — `cloudinaryUrl`/`cloudinaryId` fields renamed to `storageUrl`/`storageId`
- **UploadedImage**: Database record for device-uploaded files — already uses `storageUrl` field, no rename needed
- **Classification**: Has a `thumbnailUrl` field that stores the R2 public URL

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All file uploads (images, videos, AI-generated) are stored in R2 and return publicly accessible URLs that load within 2 seconds
- **SC-002**: Zero Cloudinary references remain in source code, configuration files, and package dependencies
- **SC-003**: Existing features (device upload, AI generation, classification thumbnails) continue to work identically from the user's perspective
- **SC-004**: The backend starts successfully with R2 credentials and fails fast with a clear error when credentials are missing
- **SC-005**: The local storage provider continues to work for development without R2 credentials
- **SC-006**: Database migration renames Cloudinary-specific fields without data loss — existing URLs are preserved as-is
