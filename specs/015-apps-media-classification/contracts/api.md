# API Contracts: Enhanced Apps & Media Classification

**Feature**: `015-apps-media-classification` | **Date**: 2026-03-16

All responses follow the standard envelope: `{ "success": boolean, "data": object | null, "message": string }`

---

## App Profile Enhancement

### Extended: Create App

`POST /api/v1/apps`

**Auth**: `verifyToken` + `verifyAdmin`

**Request body** (extended):
```json
{
  "name": "string (required, unique, max 100)",
  "description": "string (optional, max 500)",
  "platform": "android | ios | both (default: both)",
  "about": "string (optional, plain text)",
  "privacyPolicy": "string (optional, plain text)",
  "termsOfUse": "string (optional, plain text)",
  "androidShareLink": "string (optional, valid URL)",
  "iphoneShareLink": "string (optional, valid URL)",
  "contactEmail": "string (optional, valid email)"
}
```

**Response** `201`:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "string",
    "description": "string | null",
    "platform": "ANDROID | IOS | BOTH",
    "about": "string | null",
    "privacyPolicy": "string | null",
    "termsOfUse": "string | null",
    "androidShareLink": "string | null",
    "iphoneShareLink": "string | null",
    "contactEmail": "string | null",
    "createdAt": "ISO 8601",
    "updatedAt": "ISO 8601"
  },
  "message": "App created successfully"
}
```

### Extended: Update App

`PATCH /api/v1/apps/:id`

**Auth**: `verifyToken` + `verifyAdmin`

**Request body** (extended — at least one field required):
```json
{
  "name": "string (optional)",
  "description": "string (optional)",
  "platform": "android | ios | both (optional)",
  "about": "string (optional)",
  "privacyPolicy": "string (optional)",
  "termsOfUse": "string (optional)",
  "androidShareLink": "string (optional, valid URL)",
  "iphoneShareLink": "string (optional, valid URL)",
  "contactEmail": "string (optional, valid email)"
}
```

**Response** `200`: Same shape as Create App response.

### Extended: List Apps / Get App

`GET /api/v1/apps` and `GET /api/v1/apps/:id`

**Auth**: `verifyToken` + `verifyAdmin`

**Response**: Same shape — now includes all new profile fields.

### NEW: Public App Profile

`GET /api/v1/apps/:id/profile`

**Auth**: NONE (public endpoint)

**Response** `200`:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "string",
    "about": "string | null",
    "privacyPolicy": "string | null",
    "termsOfUse": "string | null",
    "androidShareLink": "string | null",
    "iphoneShareLink": "string | null",
    "contactEmail": "string | null"
  },
  "message": "App profile retrieved"
}
```

**Error** `404`:
```json
{
  "success": false,
  "data": null,
  "message": "App not found"
}
```

---

## Category Types

### Extended: Create Category

`POST /api/v1/apps/:appId/categories`

**Auth**: `verifyToken` + `verifyAdmin`

**Request body** (extended):
```json
{
  "name": "string (required, unique within app, max 100)",
  "displayOrder": "number (required, integer >= 0)",
  "type": "images | videos | image_classification (required)"
}
```

**Response** `201`:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "string",
    "appId": "uuid",
    "displayOrder": 0,
    "type": "IMAGES | VIDEOS | IMAGE_CLASSIFICATION",
    "createdAt": "ISO 8601",
    "updatedAt": "ISO 8601"
  },
  "message": "Category created successfully"
}
```

### Extended: Update Category

`PATCH /api/v1/apps/:appId/categories/:categoryId`

**Auth**: `verifyToken` + `verifyAdmin`

**Request body** (type NOT updatable):
```json
{
  "name": "string (optional)",
  "displayOrder": "number (optional)"
}
```

**Note**: The `type` field is NOT accepted in the update request. If included, it is ignored or rejected with a 400 error.

### Extended: List Categories

`GET /api/v1/apps/:appId/categories`

**Auth**: `verifyToken` + `verifyAdmin`

**Query params** (new, optional):
```
?type=images|videos|image_classification   — Filter by category type
```

**Response** `200`:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "string",
      "appId": "uuid",
      "displayOrder": 0,
      "type": "IMAGES",
      "createdAt": "ISO 8601",
      "updatedAt": "ISO 8601"
    }
  ],
  "message": "Categories retrieved"
}
```

---

## Classification CRUD

### Create Classification

`POST /api/v1/apps/:appId/categories/:categoryId/classifications`

**Auth**: `verifyToken` + `verifyAdmin`

**Precondition**: Category must have `type = IMAGE_CLASSIFICATION`. Returns 400 if not.

**Request**: `multipart/form-data`
- `name`: string (required, unique within category, max 200)
- `thumbnail`: file (required, image MIME types only, max 10 MB)

**Response** `201`:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "string",
    "thumbnailUrl": "string (Cloudinary URL)",
    "categoryId": "uuid",
    "createdAt": "ISO 8601",
    "updatedAt": "ISO 8601"
  },
  "message": "Classification created successfully"
}
```

**Errors**:
- `400`: Category type is not IMAGE_CLASSIFICATION
- `400`: Missing name or thumbnail
- `409`: Classification name already exists in this category
- `404`: Category not found

### List Classifications

`GET /api/v1/apps/:appId/categories/:categoryId/classifications`

**Auth**: `verifyToken` + `verifyAdmin`

**Response** `200`:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "string",
      "thumbnailUrl": "string",
      "categoryId": "uuid",
      "imageCount": 5,
      "createdAt": "ISO 8601",
      "updatedAt": "ISO 8601"
    }
  ],
  "message": "Classifications retrieved"
}
```

**Note**: `imageCount` is a computed field (count of UploadedImages with this classificationId).

### Update Classification

`PATCH /api/v1/apps/:appId/categories/:categoryId/classifications/:classificationId`

**Auth**: `verifyToken` + `verifyAdmin`

**Request**: `multipart/form-data` (at least one field required)
- `name`: string (optional, max 200)
- `thumbnail`: file (optional, image MIME types only)

**Response** `200`: Same shape as Create Classification response.

**Errors**:
- `409`: Name already exists in this category
- `404`: Classification not found

### Delete Classification

`DELETE /api/v1/apps/:appId/categories/:categoryId/classifications/:classificationId`

**Auth**: `verifyToken` + `verifyAdmin`

**Response** `200`:
```json
{
  "success": true,
  "data": {
    "deletedClassification": "uuid",
    "deletedImagesCount": 12
  },
  "message": "Classification and 12 image(s) deleted"
}
```

**Side effects**:
- All UploadedImages with this `classificationId` are cascade-deleted
- External storage files for deleted images are removed (best-effort)
- Audit log entry created: `{ action: 'DELETE_CLASSIFICATION', resourceId, actorId, timestamp }`

---

## Upload Flow Extensions

### Extended: Upload File

`POST /api/v1/content/upload`

**Auth**: `verifyToken`

**Request**: `multipart/form-data`
- `file`: file (required)
- `categoryId`: UUID (required)
- `isTopRated`: boolean (optional, default false)
- `mediaType`: `image | video` (required — **NEW**)
- `classificationId`: UUID (optional — **NEW**, required if category type is IMAGE_CLASSIFICATION)

**Validation rules** (by mediaType):

| Field     | mediaType=image              | mediaType=video                     |
|-----------|------------------------------|--------------------------------------|
| Max size  | 10 MB                        | 50 MB                                |
| MIME types | image/jpeg, image/png, image/gif, image/bmp, image/tiff, image/webp, image/avif, image/heic, image/svg+xml, image/x-icon | video/mp4, video/quicktime, video/x-msvideo, video/x-matroska, video/webm, video/x-flv, video/x-ms-wmv |

**Additional validation**:
- If `mediaType=image` and category type is `IMAGE_CLASSIFICATION`, `classificationId` is required
- If `mediaType=video`, `classificationId` must NOT be provided (videos don't have classifications)
- Category type must match: `image` → category type `IMAGES` or `IMAGE_CLASSIFICATION`; `video` → category type `VIDEOS`

**Response** `201`:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "storageUrl": "string",
    "thumbUrl": "string",
    "mimeType": "string",
    "sizeBytes": 1234567,
    "isTopRated": false,
    "categoryId": "uuid",
    "mediaType": "IMAGE | VIDEO",
    "classificationId": "uuid | null",
    "createdAt": "ISO 8601"
  },
  "message": "File uploaded successfully"
}
```

**Errors**:
- `400`: Invalid mediaType
- `400`: File exceeds size limit (10 MB for images, 50 MB for videos)
- `400`: Invalid MIME type for the selected mediaType
- `400`: classificationId required for IMAGE_CLASSIFICATION categories
- `400`: classificationId not allowed for VIDEO categories
- `400`: Category type mismatch (e.g., video upload to IMAGES category)
- `404`: Category not found
- `404`: Classification not found

### Extended: List Category Images

`GET /api/v1/apps/:appId/categories/:categoryId/images`

**Auth**: `verifyToken` + `verifyAdmin`

**Query params** (new, optional):
```
?classificationId=uuid     — Filter by classification (for IMAGE_CLASSIFICATION categories)
?mediaType=image|video     — Filter by media type
```

**Response** `200`: Same shape as before, with new fields on each image:
```json
{
  "success": true,
  "data": {
    "images": [
      {
        "id": "uuid",
        "imageUrl": "string",
        "thumbUrl": "string",
        "isTopRated": false,
        "source": "upload | unsplash | ai",
        "mediaType": "IMAGE | VIDEO",
        "classificationId": "uuid | null",
        "classificationName": "string | null",
        "createdAt": "ISO 8601"
      }
    ],
    "total": 45,
    "page": 1,
    "pageSize": 20
  },
  "message": "Images retrieved"
}
```

**Grouping**: When listing images for an IMAGE_CLASSIFICATION category without a `classificationId` filter, images are returned with their `classificationName` populated. The frontend groups them by classification for display.
