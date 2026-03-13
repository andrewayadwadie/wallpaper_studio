# Quickstart: Multi-Image Upload (SPEC 012)

**Branch**: `012-multi-image-upload` | **Date**: 2026-03-13

> This feature is **frontend-only**. No backend changes, no migrations, no new env vars required.

---

## Prerequisites

SPEC 008 (Device Image Upload) must be fully implemented and running:
- Backend: `POST /api/v1/content/upload` endpoint live
- Frontend: `src/features/device-upload/` base structure exists

---

## Running Locally

```bash
# 1. Start Docker services (if not already running)
docker start wallpaper-postgres wallpaper-redis

# 2. Start backend
cd backend && npm run dev      # http://localhost:3001

# 3. Start frontend
cd frontend && npm run dev     # http://localhost:5173
```

Login: `admin@example.com` / `Admin1234!`

Navigate to: **Dashboard → Upload** (sidebar)

---

## Testing the Multi-Upload Flow

### Happy path (drag-and-drop)
1. Prepare 3–5 valid JPEG/PNG files under 10 MB each
2. Drag all files onto the upload drop zone simultaneously
3. Confirm a thumbnail grid appears with one card per file
4. Select an App from the dropdown
5. Select a Category
6. Click **Upload X Files**
7. Observe:
   - Top counter: "Uploading 5 file(s)… 0 complete" → advances as files finish
   - Each card shows its own 0–100% progress bar
   - Cards transition to green ✓ "Uploaded" on success
8. Confirm summary: "X of Y files uploaded successfully"
9. Navigate to **Manage Apps** → select the app/category → confirm all images appear

### File picker (multi-select)
1. Click anywhere in the drop zone
2. In the OS file picker, hold Ctrl/Cmd and select multiple files
3. Continue as above from step 3

### Mixed batch (valid + invalid)
1. Include a file > 10 MB and a `.pdf` in the selection
2. Confirm invalid cards show error badge immediately
3. Confirm Upload button only submits valid files

### Per-card retry
1. Upload a batch; simulate a server error on one file (disconnect briefly)
2. Confirm failed card shows error message + Retry button
3. Click Retry — confirm that card re-uploads independently

### Navigation guard
1. Start uploading a batch
2. Click a different sidebar link while uploads are in progress
3. Confirm a confirmation dialog: "Uploads in progress — leaving will cancel them. Continue?"

### RTL / Arabic
1. Switch language to Arabic (language switcher in header)
2. Navigate to Upload page
3. Confirm all labels, errors, and buttons are in Arabic
4. Confirm layout is mirrored (RTL)

---

## New i18n Keys Added

Location: `frontend/src/shared/i18n/locales/{en,ar}/common.json` under `upload.batch`:

| Key | English |
|---|---|
| `upload.batch.counter` | "{{completed}} of {{total}} complete" |
| `upload.batch.uploading` | "Uploading {{active}} file(s)…" |
| `upload.batch.noValidFiles` | "No valid files to upload" |
| `upload.batch.clearAll` | "Clear All" |
| `upload.batch.addMore` | "Add More" |
| `upload.batch.uploadBatch` | "Upload {{count}} File(s)" |
| `upload.batch.uploadAnother` | "Upload Another Batch" |
| `upload.batch.goToManage` | "Go to Manage Apps" |
| `upload.batch.summary` | "{{success}} of {{total}} files uploaded successfully" |
| `upload.batch.navGuard` | "Uploads in progress — leaving will cancel them. Continue?" |
| `upload.batch.duplicate` | "Duplicate file skipped" |
| `upload.batch.maxFiles` | "Maximum 50 files per batch" |
| `upload.batch.remove` | "Remove file" |

---

## New Files Created

| File | Purpose |
|---|---|
| `features/device-upload/types/batch.ts` | `FileEntry`, `BatchState`, `BatchAction` types |
| `features/device-upload/hooks/useBatchUpload.ts` | Queue manager + concurrency pool (max 5) |
| `features/device-upload/components/FileCard.tsx` | Per-file card with preview, status, progress, retry |
| `features/device-upload/components/BatchGrid.tsx` | Responsive grid + Clear All |
| `features/device-upload/components/BatchProgressCounter.tsx` | Top-level "X of Y" counter |

## Modified Files

| File | Change |
|---|---|
| `features/device-upload/components/DropZone.tsx` | Accept `multiple` files; append mode; remove single-file warning |
| `features/device-upload/components/UploadSuccessState.tsx` | Add summary banner variant for batch completion |
| `pages/DeviceUploadPage.tsx` | Replace single-file state machine with `useBatchUpload` batch flow |
| `shared/i18n/locales/en/common.json` | Add `upload.batch.*` keys |
| `shared/i18n/locales/ar/common.json` | Add Arabic `upload.batch.*` keys |
