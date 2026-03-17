# API Contract Changes: Cloudinary → R2

## Response Field Renames

All API responses that previously returned `cloudinaryUrl` and `cloudinaryId` now return `storageUrl` and `storageId`.

### POST /api/v1/ai/generate

**Before**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "cloudinaryUrl": "https://res.cloudinary.com/...",
    "prompt": "...",
    "style": "...",
    "size": "...",
    "provider": "gemini",
    "cached": false
  },
  "message": "Image generated"
}
```

**After**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "storageUrl": "https://pub-<hash>.r2.dev/generated/<uuid>.png",
    "prompt": "...",
    "style": "...",
    "size": "...",
    "provider": "gemini",
    "cached": false
  },
  "message": "Image generated"
}
```

### GET /api/v1/ai/history

**Before**: Each item contains `cloudinaryUrl`
**After**: Each item contains `storageUrl`

### POST /api/v1/ai/save-to-app

No change to response shape. The `imageUrl` and `thumbUrl` in the created `ImageAssignment` now point to R2 URLs (sourced from `storageUrl` instead of `cloudinaryUrl`).

### POST /api/v1/content/upload

No change to response shape. The `storageUrl` and `thumbUrl` fields already use storage-agnostic names. URLs now point to R2 instead of Cloudinary.

## Environment Variables

### Removed
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_UPLOAD_PRESET`

### Added
- `R2_ACCOUNT_ID` — Cloudflare account ID
- `R2_ACCESS_KEY_ID` — R2 API token access key
- `R2_SECRET_ACCESS_KEY` — R2 API token secret key
- `R2_BUCKET_NAME` — R2 bucket name
- `R2_PUBLIC_URL` — Public bucket URL base (e.g., `https://pub-<hash>.r2.dev`)

### Changed
- `STORAGE_PROVIDER`: `'cloudinary' | 'local'` → `'r2' | 'local'`
