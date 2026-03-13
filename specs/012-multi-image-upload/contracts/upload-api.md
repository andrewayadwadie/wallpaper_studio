# API Contract: Upload Endpoint

**Feature**: 012-multi-image-upload | **Date**: 2026-03-13

> The backend endpoint is **unchanged** from SPEC 008. This document describes the contract the frontend relies on, called once per file concurrently.

---

## POST /api/v1/content/upload

**Auth**: Bearer access token (via `verifyToken` middleware). 401 if missing/invalid.
**Rate limit**: Global 100 req/min/IP.
**Content-Type**: `multipart/form-data`

### Request Fields

| Field | Type | Required | Notes |
|---|---|---|---|
| `file` | File (binary) | ✅ | Image file; max 10 MB; accepted MIME types below |
| `categoryId` | string (UUID) | ✅ | Must reference an existing Category |
| `isTopRated` | string ("true"/"false") | ✅ | Shared flag for the batch; coerced to boolean server-side |

**Accepted MIME types**: `image/jpeg`, `image/png`, `image/gif`, `image/bmp`, `image/tiff`, `image/webp`, `image/avif`, `image/heic`, `image/svg+xml`, `image/x-icon`

### Success Response — 201 Created

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "storageUrl": "https://res.cloudinary.com/...",
    "thumbUrl": "https://res.cloudinary.com/...",
    "mimeType": "image/jpeg",
    "sizeBytes": 1048576,
    "isTopRated": false,
    "categoryId": "uuid",
    "createdAt": "2026-03-13T12:00:00.000Z"
  },
  "message": "Image uploaded successfully"
}
```

### Error Responses

| HTTP | `code` field | Trigger |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Missing field, wrong MIME type, file too large |
| 401 | `UNAUTHORIZED` | Missing/expired access token |
| 404 | `CATEGORY_NOT_FOUND` | categoryId does not exist |
| 409 | `DUPLICATE_IMAGE` | Image already assigned (if server detects duplicate) |
| 503 | `STORAGE_UNAVAILABLE` | Cloudinary/storage unreachable |

Error envelope:
```json
{
  "success": false,
  "data": null,
  "message": "Human-readable description"
}
```

### Frontend Error Mapping (per FileCard)

| `code` | Displayed error string (i18n key) |
|---|---|
| `CATEGORY_NOT_FOUND` | `upload.error.categoryNotFound` |
| `STORAGE_UNAVAILABLE` | `upload.error.storageUnavailable` |
| `DUPLICATE_IMAGE` | `upload.error.duplicate` |
| anything else | `upload.error.uploadFailed` |

### Upload Progress

Progress is tracked via Axios `onUploadProgress` callback per request:

```ts
onUploadProgress: (e) => {
  const percent = Math.round((e.loaded * 100) / (e.total ?? 1))
  dispatch({ type: 'SET_PROGRESS', id: entry.id, progress: percent })
}
```
