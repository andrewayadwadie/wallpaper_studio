# Research: Enhanced Apps & Media Classification

**Feature**: `015-apps-media-classification` | **Date**: 2026-03-16

## R1: Category Type Enum — Prisma Enum vs String Field

**Decision**: Use a Prisma enum `CategoryType` with values `IMAGES`, `VIDEOS`, `IMAGE_CLASSIFICATION`.

**Rationale**: Prisma enums map to PostgreSQL enums, providing database-level constraint enforcement. The project already uses this pattern successfully with `Platform` (ANDROID/IOS/BOTH) and `Provider` (GEMINI/NANO_BANANA). Enum values are validated at the DB layer, preventing invalid states without additional application code.

**Alternatives considered**:
- String field with Zod validation only: Rejected — no DB-level constraint, allows invalid values via direct SQL or ORM bypass.
- PostgreSQL CHECK constraint on a string column: Rejected — adds complexity with no benefit over native enum support that Prisma already provides.

## R2: Classification Thumbnail Storage

**Decision**: Reuse the existing Cloudinary upload pipeline (already in `upload.service.ts`) for classification thumbnails. Store the resulting URL in the Classification model's `thumbnailUrl` field.

**Rationale**: The project already has a working Cloudinary integration with local-filesystem fallback for development. Classification thumbnails are just images — no special processing needed. Reusing the existing service avoids code duplication and leverages tested upload logic.

**Alternatives considered**:
- Separate upload endpoint for thumbnails: Rejected — unnecessary complexity; the existing multipart upload service handles this case.
- Base64 storage in database: Rejected — violates storage best practices, bloats DB, no CDN benefits.

## R3: Video MIME Type Validation

**Decision**: Extend the existing MIME type whitelist in `upload.service.ts` with a separate video whitelist. The upload controller branches on the `mediaType` request field to select the correct whitelist and size limit.

**Video MIME types**: `video/mp4`, `video/quicktime` (MOV), `video/x-msvideo` (AVI), `video/x-matroska` (MKV), `video/webm`, `video/x-flv` (FLV), `video/x-ms-wmv` (WMV).

**Video max size**: 50 MB (separate from image 10 MB limit).

**Rationale**: The existing upload pipeline handles multipart/form-data with streaming. Videos are larger but the same flow applies — validate MIME type, check size, store via Cloudinary (which supports video), persist record. No architectural change needed.

**Alternatives considered**:
- Chunked upload for large videos: Rejected for now — 50 MB is within Cloudinary's single-upload limit and standard HTTP upload capability. Can be added later if needed.
- Server-side video transcoding: Rejected — out of scope. Videos stored as-is.

## R4: Extending UploadedImage vs New Table

**Decision**: Extend the existing `UploadedImage` model with two new fields: `mediaType` (enum: IMAGE/VIDEO, default IMAGE) and `classificationId` (optional FK → Classification).

**Rationale**: Images and videos share identical metadata (userId, categoryId, storageUrl, thumbUrl, mimeType, sizeBytes, isTopRated, source, createdAt). Adding a discriminator field (`mediaType`) is simpler than creating a separate table with duplicate columns. The existing `getCategoryImages` query in `apps.service.ts` already merges UploadedImage with ImageAssignment — adding a mediaType filter is trivial.

**Alternatives considered**:
- Separate `UploadedVideo` table: Rejected — 100% column overlap with UploadedImage. Would require duplicating all queries, hooks, and API functions.
- Rename table to `UploadedMedia`: Considered but rejected — would require migration rename, update all Prisma references, and break existing code. Adding a `mediaType` field is non-breaking.

## R5: Migration Strategy for Existing Data

**Decision**: Single migration that:
1. Creates `CategoryType` enum with values `IMAGES`, `VIDEOS`, `IMAGE_CLASSIFICATION`.
2. Creates `MediaType` enum with values `IMAGE`, `VIDEO`.
3. Adds `type` column to `categories` table with default `IMAGES` (backfills existing rows).
4. Adds six new columns to `apps` table (all nullable).
5. Creates `classifications` table with FK to categories.
6. Adds `mediaType` column to `uploaded_images` with default `IMAGE`.
7. Adds `classificationId` column to `uploaded_images` (nullable FK → classifications).

**Rationale**: Single migration ensures atomicity. Default values handle existing data without a separate data migration script. All changes are additive (new columns, new table, new enum) — no existing column modifications or deletions.

**Alternatives considered**:
- Multiple sequential migrations: Rejected — unnecessary complexity for additive changes. Single migration is cleaner and easier to roll back.

## R6: Public App Profile Endpoint

**Decision**: Add a new route `GET /api/v1/apps/:id/profile` that is NOT guarded by `verifyToken`. Returns only the profile fields (about, privacyPolicy, termsOfUse, androidShareLink, iphoneShareLink, contactEmail) plus app name and id.

**Rationale**: Mobile apps need to display privacy policy, terms, and sharing links without requiring user authentication. A dedicated profile endpoint limits the exposed surface area — it does not return internal fields like platform, createdAt, or category data.

**Alternatives considered**:
- Make the existing `GET /api/v1/apps/:id` endpoint public: Rejected — exposes all app data including categories and internal metadata. Violates least-privilege principle.
- Separate public router prefix (e.g., `/api/v1/public/apps/:id`): Considered but rejected — adds routing complexity. A sub-resource route (`/profile`) on the existing apps path is idiomatic REST.

## R7: Classification CRUD Placement

**Decision**: Classification endpoints are nested under the apps module as sub-resources of categories: `POST /api/v1/apps/:appId/categories/:categoryId/classifications`.

**Rationale**: Classifications are tightly coupled to categories — they only exist within image_classification categories. Nesting follows REST sub-resource conventions and matches the existing pattern where categories are nested under apps. Service/controller/schema files are added to the existing `apps` module directory.

**Alternatives considered**:
- Separate `classifications` module: Rejected — would create a very thin module with tight coupling to apps/categories anyway. The module boundary would be artificial.
- Flat endpoint (e.g., `POST /api/v1/classifications`): Rejected — loses the natural parent-child relationship and requires passing appId/categoryId in the body instead of the URL.

## R8: Upload Flow — Media Type Selection UX

**Decision**: Add a `MediaTypeSelector` component that renders as a segmented toggle (two buttons: "Images" / "Videos") at the top of the upload page, above the drop zone. Selection state is managed in the page component and passed down to DropZone (for MIME filtering) and UploadForm (for category filtering and classification dropdown).

**Rationale**: A simple toggle is the clearest UX for a binary choice. It's visible before any other interaction, making the media type constraint clear from the start. The toggle pattern is already used in the dashboard for language switching.

**Alternatives considered**:
- Dropdown select: Rejected — two options don't warrant a dropdown; toggle is faster and more discoverable.
- Auto-detect from file: Rejected — user must choose categories first, which are filtered by type. Auto-detection would require re-filtering after file selection, creating a confusing flow.

## R9: Cloudinary Video Upload Support

**Decision**: Use the same `cloudinary.uploader.upload()` method with `resource_type: 'video'` for video files. Cloudinary's Node.js SDK supports video upload with the same API — only the `resource_type` parameter changes.

**Rationale**: The existing `upload.service.ts` already uses Cloudinary's upload API. Video support requires minimal code change — detect mediaType from the request and pass the appropriate `resource_type`. Cloudinary handles video storage, CDN, and URL generation identically to images.

**Alternatives considered**:
- Separate video storage provider: Rejected — Cloudinary already supports video and is already integrated. Adding a second provider adds unnecessary complexity.
- `upload_large()` for chunked upload: Not needed for 50 MB limit — standard upload handles this. Can be added later if limit increases.
