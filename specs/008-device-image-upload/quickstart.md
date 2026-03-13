# Quickstart: Device Image Upload (SPEC 008)

**Branch**: `008-device-image-upload` | **Date**: 2026-03-11

---

## Prerequisites

- SPEC 007 (Apps & Categories Management) fully implemented and database migrated
- Backend running on `http://localhost:3001`
- Frontend running on `http://localhost:5173`
- Logged in as admin (`admin@example.com / Admin1234!`)
- At least one App and one Category exist in the system

## Dev Setup

```bash
# backend/.env additions (copy from .env.example)
STORAGE_PROVIDER=local          # Use "cloudinary" for production
UPLOAD_DIR=./uploads            # Created automatically on first upload (local mode)

# OR for Cloudinary (already configured if SPEC 003 is set up):
STORAGE_PROVIDER=cloudinary
# CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET already set
```

```bash
# Apply migration
cd backend
npx prisma migrate dev --name add_uploaded_images

# Restart backend
npm run dev
```

## Manual E2E Scenarios

### S1 — Basic Upload via Drag-and-Drop

1. Navigate to `http://localhost:5173/dashboard/upload`
2. Drag a JPEG file (< 10 MB) onto the dashed drop zone
3. **Expected**: Drop zone border turns cyan on hover; preview of image appears after drop
4. Select an App from the dropdown → Category dropdown becomes enabled
5. Select a Category
6. Click "Upload"
7. **Expected**: Progress bar fills 0→100%; success state shows uploaded image, "View in App" and "Upload Another" buttons

### S2 — File Picker Fallback

1. Navigate to `/dashboard/upload`
2. Click anywhere in the upload zone (do NOT drag)
3. **Expected**: OS file picker opens; filtered to image types
4. Select a PNG
5. Complete form, click Upload
6. **Expected**: Same success flow as S1

### S3 — Client-Side Validation: File Too Large

1. Navigate to `/dashboard/upload`
2. Drag a file > 10 MB onto the drop zone
3. **Expected**: Error message appears immediately ("File too large — max 10 MB"); no network request; drop zone resets

### S4 — Client-Side Validation: Wrong File Type

1. Navigate to `/dashboard/upload`
2. Drop a `.pdf` or `.txt` file
3. **Expected**: Error message "Unsupported file type"; no network request

### S5 — Category Selector Resets on App Change

1. Select App A → select Category A1
2. Change App to App B
3. **Expected**: Category selector resets to empty; new categories load for App B

### S6 — Upload Button Disabled Until Complete

1. Navigate to `/dashboard/upload`
2. Select a valid file but do NOT choose an App/Category
3. **Expected**: Upload button is disabled (greyed out)
4. Select App but not Category → still disabled
5. Select Category → Upload button becomes enabled

### S7 — Uploaded Image Appears in Manage Apps

1. Complete S1 successfully; note the Category you selected
2. Click "View in App"
3. **Expected**: Navigates to `/dashboard/manage`
4. Select the same App and expand the same Category
5. **Expected**: Uploaded image appears in the image grid (source badge: "Device Upload")

### S8 — "Upload Another" Resets Page

1. Complete a successful upload (S1)
2. Click "Upload Another"
3. **Expected**: Page resets to initial state — empty drop zone, no form, no preview

### S9 — RTL Layout (Arabic)

1. Switch language to Arabic via the language toggle
2. Navigate to `/dashboard/upload`
3. **Expected**: All text is in Arabic; layout is RTL (drop zone text aligned right, progress bar flows RTL, buttons on correct side)
4. Complete a full upload
5. **Expected**: Success state also in Arabic

### S10 — Server-Side Validation Bypass

1. Using Postman, POST to `/api/v1/content/upload` with a PDF file and `Content-Type: image/jpeg` header
2. **Expected**: `415 Unsupported file type: application/pdf` (server detects actual MIME regardless of header)

### S11 — Multiple Files Dropped

1. Select 3 files and drag them all onto the drop zone simultaneously
2. **Expected**: Only the first file is processed; a hint message says "Only one file at a time"

### S12 — No Categories for Selected App

1. Create a new App with zero categories
2. Navigate to Upload, select that App
3. **Expected**: Category dropdown shows empty state ("No categories yet"); Upload button remains disabled

---

## API Quick Test (curl)

```bash
# Upload a local image
curl -X POST http://localhost:3001/api/v1/content/upload \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -F "file=@/path/to/image.jpg" \
  -F "categoryId=YOUR_CATEGORY_UUID" \
  -F "isTopRated=false"

# Expected: 201 with storageUrl
```
