# Research: Device Image Upload

**Branch**: `008-device-image-upload` | **Date**: 2026-03-11

---

## Decision 1: Multipart Upload Library

**Decision**: Use existing `@fastify/multipart@8.3.1` already registered in `backend/src/app.ts`.

**Rationale**: The project already uses it for AI reference image uploads (`POST /api/v1/ai/reference-upload`). The exact same pattern applies — read `request.file()`, drain the async stream into a Buffer, validate MIME type and size in the controller. Zero new dependencies required.

**Current config**: `limits: { fileSize: 5 * 1024 * 1024 }` (5 MB). Must be bumped to 10 MB for this feature. AI controller still enforces its own 5 MB check manually, so the existing endpoint is unaffected.

**Alternatives considered**:
- `busboy` directly — lower-level, more boilerplate, no benefit over the Fastify plugin already in use.
- `multer` — Express-specific, incompatible with Fastify.

---

## Decision 2: Storage Strategy

**Decision**: Dual-mode storage behind an env-variable switch (`STORAGE_PROVIDER`).
- `STORAGE_PROVIDER=cloudinary` (default, production) → upload Buffer via `cloudinary.uploader.upload()` using a base64 data URI. Returns `secure_url` as `storageUrl`. Uses `CLOUDINARY_UPLOAD_PRESET` already configured in the project.
- `STORAGE_PROVIDER=local` (development) → write Buffer to `UPLOAD_DIR` (default: `./uploads/`, served via `@fastify/static`). Returns `/uploads/<uuid>.<ext>` as `storageUrl`.

**Rationale**: Cloudinary is already integrated (`cloudinary@2.9.0`, config in `backend/src/shared/lib/cloudinary.ts`, env vars already in `.env`). Reusing the existing singleton is zero-cost. Local mode mirrors the AI `referenceStore` pattern (temp file writing to `os.tmpdir()`) but uses a persistent directory so files survive restarts.

**Alternatives considered**:
- AWS S3 — no existing integration; requires new SDK, IAM config. Too much new surface for this feature.
- Always Cloudinary — blocks local-only development when no Cloudinary credentials available.

---

## Decision 3: Database Model

**Decision**: New `UploadedImage` Prisma model (separate table `uploaded_images`). Parallel to `GeneratedImage`. Fields: `id UUID PK`, `userId UUID FK→User`, `categoryId UUID FK→Category`, `storageUrl VARCHAR`, `thumbUrl VARCHAR`, `mimeType VARCHAR(100)`, `sizeBytes INT`, `isTopRated BOOLEAN DEFAULT false`, `source VARCHAR(20) DEFAULT 'upload'`, `createdAt DATETIME`.

**Rationale**: Per clarification session — do NOT extend or modify `ImageAssignment`. The `UploadedImage` table is its own first-class entity. Mirrors the `GeneratedImage` pattern already established for AI images.

**Manage Apps integration**: The `getCategoryImages` query in `categories.service.ts` currently returns only `imageAssignments`. This will be extended to also query `uploadedImages` for the same `categoryId` and merge results, unified under a common `ImageSummary` shape. This is the only change to SPEC 007 code.

---

## Decision 4: Frontend Upload Mechanism

**Decision**: Use Axios with `onUploadProgress` callback for real progress reporting. `FormData` with `file`, `categoryId`, and `isTopRated` fields.

**Rationale**: Project already uses Axios with a configured singleton + interceptors (`frontend/src/shared/lib/axios.ts`). The `onUploadProgress` callback receives `ProgressEvent` with `loaded` and `total` bytes — directly maps to a 0–100% progress bar. No additional library needed.

**Drag-and-drop**: Native HTML5 drag events (`onDragEnter`, `onDragOver`, `onDrop`) on a `<div>`. No external library. The `DataTransfer.files[0]` provides the `File` object identical to the `<input type="file">` result. Client-side MIME validation uses `file.type`; size validation uses `file.size`.

**Alternatives considered**:
- `react-dropzone` — adds a dependency for functionality achievable with 30 lines of native handlers.
- `react-query` mutation for upload — TanStack Query `useMutation` doesn't support progress events natively; easier to use Axios directly and manage progress state locally.

---

## Decision 5: New Backend Module vs Extending Content Module

**Decision**: Add the upload endpoint to the existing `content` module (`backend/src/modules/content/`). New files: `upload.service.ts` (storage abstraction). Existing files extended: `content.schema.ts`, `content.controller.ts`, `content.routes.ts`.

**Rationale**: The upload feature is content management — it stores an image into a category. The `content` module already owns `assignImage`, `updateImage`, `deleteImage`. Keeping it there avoids a new module registration in `app.ts` and matches the layered architecture principle.

**Alternatives considered**:
- New `upload` module — unnecessary isolation for a single endpoint; adds boilerplate with no benefit.

---

## Decision 6: `@fastify/static` for Local Dev Serving

**Decision**: Register `@fastify/static` in `backend/src/app.ts` **only** when `STORAGE_PROVIDER=local`. Serves from `UPLOAD_DIR` at `/uploads/*`.

**Package**: `@fastify/static` — already a transitive dependency of Fastify ecosystem; likely already installed. If not, add `@fastify/static@^8.x`.

**Alternatives considered**:
- Streaming files manually — more code, less secure (no path traversal protection).
