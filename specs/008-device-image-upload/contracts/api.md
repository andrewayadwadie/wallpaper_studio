# API Contracts: Device Image Upload

**Branch**: `008-device-image-upload` | **Date**: 2026-03-11

---

## Endpoint: Upload Device Image

### `POST /api/v1/content/upload`

**Auth**: `Authorization: Bearer <accessToken>` (verifyToken middleware)
**Content-Type**: `multipart/form-data`

#### Request Fields

| Field | Type | Required | Constraints |
|---|---|---|---|
| `file` | binary (image) | yes | MIME: see allowed list below; max 10 MB |
| `categoryId` | string | yes | UUID v4 |
| `isTopRated` | string | no | `"true"` or `"false"` (default: `"false"`) |

**Allowed MIME types**: `image/jpeg`, `image/png`, `image/gif`, `image/bmp`, `image/tiff`, `image/webp`, `image/avif`, `image/heic`, `image/svg+xml`, `image/x-icon`

#### Success Response — `201 Created`

```json
{
  "success": true,
  "data": {
    "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "storageUrl": "https://res.cloudinary.com/demo/image/upload/v1234567890/uploads/abc123.jpg",
    "thumbUrl": "https://res.cloudinary.com/demo/image/upload/v1234567890/uploads/abc123.jpg",
    "mimeType": "image/jpeg",
    "sizeBytes": 2048000,
    "isTopRated": false,
    "categoryId": "3fa85f64-5717-4562-b3fc-2c963f66afa7",
    "createdAt": "2026-03-11T10:30:00.000Z"
  },
  "message": "Image uploaded successfully"
}
```

#### Error Responses

| HTTP | `success` | `message` | Condition |
|---|---|---|---|
| `400` | `false` | `"No file provided"` | Missing `file` field in form |
| `400` | `false` | `"categoryId is required"` | Missing `categoryId` |
| `400` | `false` | `"Invalid categoryId"` | `categoryId` is not a valid UUID |
| `413` | `false` | `"File too large (max 10 MB)"` | File exceeds 10 MB |
| `415` | `false` | `"Unsupported file type: <mimetype>"` | MIME not in allowed list |
| `404` | `false` | `"Category not found"` | `categoryId` does not exist |
| `401` | `false` | `"Unauthorized"` | Missing or invalid access token |
| `503` | `false` | `"Storage unavailable, please try again"` | Cloudinary or local write failed |

---

## Modified Endpoint: Get Category Images

### `GET /api/v1/apps/:appId/categories/:categoryId/images`

**Change**: Response now includes both Unsplash-assigned images (`imageAssignments`) and device-uploaded images (`uploadedImages`) for the category, merged and sorted by date descending.

**No change to request shape or pagination parameters.**

#### Response Item Shape (unified)

```json
{
  "id": "uuid",
  "imageUrl": "https://...",
  "thumbUrl": "https://...",
  "photographerName": "Device Upload",
  "isTopRated": false,
  "width": 0,
  "height": 0,
  "assignedAt": "2026-03-11T10:30:00.000Z",
  "source": "upload"
}
```

**New field**: `source` — `"unsplash"` | `"ai"` | `"upload"`. Frontend can use this to conditionally show/hide certain actions (e.g., hide "Photographer" for non-Unsplash images).

For device uploads: `photographerName = "Device Upload"`, `width = 0`, `height = 0` (not available without image processing), `source = "upload"`.

---

## Postman Collection Addition

**Folder**: `Content` (existing)
**New request**: `POST Upload Device Image`

```json
{
  "name": "Upload Device Image",
  "request": {
    "method": "POST",
    "url": "{{baseUrl}}/api/v1/content/upload",
    "auth": { "type": "bearer", "bearer": [{ "key": "token", "value": "{{accessToken}}" }] },
    "body": {
      "mode": "formdata",
      "formdata": [
        { "key": "file", "type": "file", "src": "" },
        { "key": "categoryId", "value": "{{categoryId}}", "type": "text" },
        { "key": "isTopRated", "value": "false", "type": "text" }
      ]
    }
  }
}
```
