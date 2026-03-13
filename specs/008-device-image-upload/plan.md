# Implementation Plan: Device Image Upload

**Branch**: `008-device-image-upload` | **Date**: 2026-03-11 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/008-device-image-upload/spec.md`

---

## Summary

Add a device image upload page to the dashboard allowing admins to drag-and-drop or browse a local image file, assign it to an app category, and store it permanently. Backend uses a new `UploadedImage` table and a storage abstraction that switches between local filesystem (dev) and Cloudinary (prod) via `STORAGE_PROVIDER` env var. Frontend is a dedicated `/dashboard/upload` route with a drop zone, preview, assignment form, progress bar, and success/error states — fully localized in EN + AR.

---

## Technical Context

**Language/Version**: TypeScript 5.4+ (backend + frontend)
**Primary Dependencies**: Fastify 4, `@fastify/multipart@8.3.1` (already registered), `cloudinary@2.9.0` (already installed), `@fastify/static@^8` (new — local dev serving), Prisma 5, React 18, Axios, TanStack Query v5, react-i18next, Tailwind CSS, Shadcn/ui
**Storage**: PostgreSQL 15+ (new `uploaded_images` table) + Cloudinary CDN (prod) / local filesystem (dev)
**Testing**: No test tasks (not requested in spec)
**Target Platform**: Node.js 20 LTS (backend), Browser (frontend)
**Project Type**: Web application (dashboard)
**Performance Goals**: Upload of a 10 MB file completes within 30 seconds on broadband; progress bar reflects actual bytes
**Constraints**: File ≤ 10 MB server-side; 10 accepted MIME types; admin-only endpoint; RTL-safe UI
**Scale/Scope**: Single-admin dashboard; concurrent uploads not a concern at this scale

---

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Clean Layered Architecture | ✅ PASS | New `upload.service.ts` in content module; routes → controller → service → repository → DB |
| II. Type-Safety | ✅ PASS | Zod schema for request validation; Prisma types for DB; no `any` |
| III. Security by Default | ✅ PASS | `verifyToken` guard on upload endpoint; server-side MIME + size validation; global rate limit inherited |
| IV. Observability | ✅ PASS | Pino structured logging in upload service; AppError for all domain errors |
| V. Localization-First | ✅ PASS | All strings via `upload.*` i18n keys; RTL-safe Tailwind logical properties |

No violations. Complexity Tracking table not required.

---

## Project Structure

### Documentation (this feature)

```text
specs/008-device-image-upload/
├── plan.md              ← this file
├── research.md          ← Phase 0 output
├── data-model.md        ← Phase 1 output
├── quickstart.md        ← Phase 1 output
├── contracts/api.md     ← Phase 1 output
└── tasks.md             ← Phase 2 output (/speckit.tasks)
```

### Source Code (affected paths)

```text
backend/
├── prisma/
│   ├── schema.prisma                          ← add UploadedImage model + relations
│   └── migrations/<timestamp>_add_uploaded_images/
├── src/
│   ├── app.ts                                 ← bump multipart limit 5MB→10MB; register @fastify/static (local mode)
│   ├── shared/
│   │   ├── config/env.ts                      ← add STORAGE_PROVIDER, UPLOAD_DIR
│   │   └── services/
│   │       └── upload.service.ts              ← NEW: storeFile() — Cloudinary or local
│   └── modules/
│       └── content/
│           ├── content.schema.ts              ← add UploadImageSchema (multipart fields)
│           ├── content.service.ts             ← add uploadImage() service function
│           ├── content.controller.ts          ← add uploadImage handler + updated getCategoryImages
│           └── content.routes.ts             ← add POST /upload route
│   └── modules/
│       └── apps/
│           └── categories.service.ts          ← extend getCategoryImages() to union UploadedImages

frontend/
├── src/
│   ├── router/index.tsx                       ← add /dashboard/upload route
│   ├── layouts/DashboardLayout.tsx            ← add Upload nav item
│   ├── pages/
│   │   └── DeviceUploadPage.tsx               ← NEW: page component
│   ├── features/
│   │   └── device-upload/
│   │       ├── api/
│   │       │   └── uploadApi.ts               ← NEW: uploadImage() with onProgress
│   │       ├── hooks/
│   │       │   └── useUploadImage.ts          ← NEW: upload mutation + progress state
│   │       └── components/
│   │           ├── DropZone.tsx               ← NEW: drag-and-drop + file picker
│   │           ├── FilePreview.tsx            ← NEW: image preview after selection
│   │           ├── UploadForm.tsx             ← NEW: app/category selectors + checkbox
│   │           ├── UploadProgressBar.tsx      ← NEW: 0–100% progress indicator
│   │           └── UploadSuccessState.tsx     ← NEW: post-upload success view
│   └── shared/
│       └── i18n/locales/
│           ├── en/common.json                 ← add upload.* keys
│           └── ar/common.json                 ← add upload.* keys (Arabic)

backend/.env.example                           ← add STORAGE_PROVIDER, UPLOAD_DIR
```

---

## Phase 0: Research Findings

All resolved. See [research.md](research.md).

Key decisions:
- Reuse `@fastify/multipart` (bump global limit to 10 MB)
- Storage via `upload.service.ts` — dual-mode Cloudinary/local
- New `UploadedImage` Prisma model (no changes to `ImageAssignment`)
- Native HTML5 drag events + Axios `onUploadProgress` for frontend
- Upload endpoint in existing `content` module

---

## Phase 1: Design Artifacts

### Data Model → [data-model.md](data-model.md)

- New `UploadedImage` model with 10 fields
- `User` and `Category` models gain `uploadedImages` relation
- Migration: `add_uploaded_images`
- New env vars: `STORAGE_PROVIDER`, `UPLOAD_DIR`

### API Contracts → [contracts/api.md](contracts/api.md)

- `POST /api/v1/content/upload` — multipart; returns 201 with image record
- `GET /api/v1/apps/:appId/categories/:categoryId/images` — modified to union `UploadedImage` results
- New `source` field on `ImageSummary` response items

### Quickstart → [quickstart.md](quickstart.md)

12 E2E test scenarios covering: drag-and-drop, file picker, client validation, server validation, category reset, disabled states, Manage Apps integration, Upload Another, RTL, multiple files, empty category.

---

## Implementation Design Notes

### Backend: `upload.service.ts`

```typescript
// Cloudinary path: upload base64 data URI
const dataUri = `data:${mimeType};base64,${buffer.toString('base64')}`
const result = await cloudinary.uploader.upload(dataUri, {
  folder: 'uploads',
  ...(uploadPreset ? { upload_preset: uploadPreset } : {}),
})
return { storageUrl: result.secure_url, thumbUrl: result.secure_url, publicId: result.public_id }

// Local path: write to UPLOAD_DIR
const ext = mimeType.split('/')[1] ?? 'bin'
const filename = `${randomUUID()}.${ext}`
const filePath = path.join(uploadDir, filename)
await fs.promises.mkdir(uploadDir, { recursive: true })
await fs.promises.writeFile(filePath, buffer)
return { storageUrl: `/uploads/${filename}`, thumbUrl: `/uploads/${filename}` }
```

### Backend: `content.schema.ts` (multipart fields are text fields alongside the file)

```typescript
export const UploadImageSchema = z.object({
  categoryId: z.string().uuid(),
  isTopRated: z.preprocess(v => v === 'true', z.boolean()).default(false),
})
```
Note: file validation (MIME, size) done in controller after `request.file()`, not via Zod (multipart body fields are separate from the file part).

### Backend: `categories.service.ts` — `getCategoryImages` extension

```typescript
// After existing imageAssignment query, add:
const uploadedImgs = await prisma.uploadedImage.findMany({
  where: { categoryId },
  orderBy: { createdAt: 'desc' },
  skip, take: limit,
})
// Map to ImageSummary shape and merge + re-sort + re-paginate
```

### Frontend: `DropZone.tsx` — key event handlers

```tsx
onDragOver: (e) => { e.preventDefault(); setIsDragging(true) }
onDragLeave: () => setIsDragging(false)
onDrop: (e) => { e.preventDefault(); setIsDragging(false); processFile(e.dataTransfer.files[0]) }
onClick: () => fileInputRef.current?.click()
// Hidden <input type="file" accept="image/*" ref={fileInputRef} onChange={e => processFile(e.target.files[0])} />
```

### Frontend: `useUploadImage.ts` — progress tracking

```typescript
const [progress, setProgress] = useState(0)
const mutation = useMutation({
  mutationFn: (vars) => uploadApi.uploadImage(vars.file, vars.categoryId, vars.isTopRated, setProgress),
  onSettled: () => setProgress(0),
})
```

### Frontend: i18n keys structure

```json
"upload": {
  "pageTitle": "Upload Image",
  "pageSubtitle": "Upload an image from your device and assign it to an app category",
  "dropZone": {
    "instruction": "Drag & drop an image here",
    "or": "or",
    "browse": "Browse files",
    "hint": "Supports JPEG, PNG, WebP, GIF, HEIC and more — max 10 MB",
    "multipleFiles": "Only one file at a time"
  },
  "form": {
    "app": "Select App",
    "appPlaceholder": "Choose an app",
    "category": "Select Category",
    "categoryPlaceholder": "Choose a category",
    "categoryEmpty": "No categories yet",
    "topRated": "Mark as Top Rated",
    "submit": "Upload Image",
    "uploading": "Uploading..."
  },
  "success": {
    "title": "Upload complete!",
    "viewInApp": "View in App",
    "uploadAnother": "Upload Another"
  },
  "error": {
    "tooLarge": "File too large — max 10 MB",
    "badType": "Unsupported file type",
    "uploadFailed": "Upload failed — please try again",
    "categoryNotFound": "Category not found, please reselect",
    "storageUnavailable": "Storage unavailable, please try again later"
  },
  "nav": "Upload"
}
```

Arabic equivalents in `ar/common.json`.

---

## Sidebar nav label

English: `"Upload"` | Arabic: `"رفع ملف"`
Route: `/dashboard/upload` | Icon: `Upload` (from lucide-react)
Position: After "Manage" in the sidebar nav list.
