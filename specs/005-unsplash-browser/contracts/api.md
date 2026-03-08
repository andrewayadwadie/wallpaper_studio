# API Contracts: Unsplash Image Browser

**Branch**: `005-unsplash-browser` | **Date**: 2026-03-09
**Base URL**: `/api/v1/unsplash`
**Auth**: All endpoints require `Authorization: Bearer <accessToken>` header
**Envelope**: All responses use `{ success: boolean, data: T | null, message: string }`

---

## GET /api/v1/unsplash/trending

Returns a paginated list of trending/popular Unsplash photos.

### Query Parameters

| Param | Type | Default | Max | Description |
|-------|------|---------|-----|-------------|
| `page` | integer | `1` | — | Page number (1-based) |
| `perPage` | integer | `20` | `30` | Results per page |

### Response 200

```json
{
  "success": true,
  "data": {
    "photos": [
      {
        "id": "abc123",
        "description": "Mountain sunset",
        "width": 4000,
        "height": 6000,
        "likes": 1523,
        "urls": {
          "full": "https://images.unsplash.com/photo-abc123?ixid=...",
          "regular": "https://images.unsplash.com/photo-abc123?w=1080...",
          "thumb": "https://images.unsplash.com/photo-abc123?w=200..."
        },
        "downloadLocation": "https://api.unsplash.com/photos/abc123/download?...",
        "photographer": {
          "name": "Jane Doe",
          "profileUrl": "https://unsplash.com/@janedoe"
        }
      }
    ],
    "page": 1,
    "perPage": 20
  },
  "message": "OK"
}
```

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 429 | `UNSPLASH_RATE_LIMITED` | Unsplash API rate limit reached |
| 502 | `UNSPLASH_UNAVAILABLE` | Upstream Unsplash API unreachable |

---

## GET /api/v1/unsplash/search

Searches Unsplash photos by query keyword with pagination.

### Query Parameters

| Param | Type | Required | Default | Max | Description |
|-------|------|----------|---------|-----|-------------|
| `q` | string | Yes | — | — | Search keyword |
| `page` | integer | No | `1` | — | Page number |
| `perPage` | integer | No | `20` | `30` | Results per page |

### Response 200

```json
{
  "success": true,
  "data": {
    "photos": [ /* same UnsplashPhoto shape as /trending */ ],
    "total": 1482,
    "totalPages": 75,
    "page": 1,
    "perPage": 20
  },
  "message": "OK"
}
```

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 400 | `VALIDATION_ERROR` | `q` is missing or empty |
| 429 | `UNSPLASH_RATE_LIMITED` | Rate limit reached |
| 502 | `UNSPLASH_UNAVAILABLE` | Upstream unreachable |

---

## GET /api/v1/unsplash/collections

Returns a paginated list of curated Unsplash collections.

### Query Parameters

| Param | Type | Default | Max |
|-------|------|---------|-----|
| `page` | integer | `1` | — |
| `perPage` | integer | `20` | `30` |

### Response 200

```json
{
  "success": true,
  "data": {
    "collections": [
      {
        "id": "col456",
        "title": "Architecture",
        "description": "Buildings and structures",
        "totalPhotos": 234,
        "coverPhoto": {
          "id": "xyz789",
          "urls": { "regular": "...", "thumb": "..." },
          "photographer": { "name": "John Smith", "profileUrl": "..." }
        }
      }
    ],
    "page": 1,
    "perPage": 20
  },
  "message": "OK"
}
```

---

## GET /api/v1/unsplash/collections/:id/photos

Returns paginated photos from a specific Unsplash collection.

### Path Parameters

| Param | Type | Description |
|-------|------|-------------|
| `id` | string | Unsplash collection ID |

### Query Parameters

| Param | Type | Default | Max |
|-------|------|---------|-----|
| `page` | integer | `1` | — |
| `perPage` | integer | `20` | `30` |

### Response 200

```json
{
  "success": true,
  "data": {
    "collectionId": "col456",
    "photos": [ /* same UnsplashPhoto shape */ ],
    "page": 1,
    "perPage": 20
  },
  "message": "OK"
}
```

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 404 | `COLLECTION_NOT_FOUND` | Collection ID does not exist on Unsplash |
| 429 | `UNSPLASH_RATE_LIMITED` | Rate limit reached |

---

## POST /api/v1/unsplash/photos/:id/trigger-download

Fires the Unsplash download-tracking call required by their Terms of Service. Called by the frontend when a user initiates a download.

### Path Parameters

| Param | Type | Description |
|-------|------|-------------|
| `id` | string | Unsplash photo ID |

### Request Body

```json
{
  "downloadLocation": "https://api.unsplash.com/photos/abc123/download?ixid=..."
}
```

### Response 200

```json
{
  "success": true,
  "data": { "downloadUrl": "https://images.unsplash.com/photo-abc123?..." },
  "message": "Download triggered"
}
```

**Note**: The response `downloadUrl` is the full-resolution download URL returned by Unsplash after the trigger. The frontend uses this URL to initiate the browser download.

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 400 | `VALIDATION_ERROR` | `downloadLocation` is missing or not a valid URL |
| 429 | `UNSPLASH_RATE_LIMITED` | Rate limit reached |

---

## POST /api/v1/unsplash/save

Saves an Unsplash photo reference into a specified app category.

### Request Body

```json
{
  "unsplashId": "abc123",
  "imageUrl": "https://images.unsplash.com/photo-abc123?...",
  "thumbUrl": "https://images.unsplash.com/photo-abc123?w=200...",
  "photographerName": "Jane Doe",
  "photographerUrl": "https://unsplash.com/@janedoe",
  "description": "Mountain sunset",
  "width": 4000,
  "height": 6000,
  "categoryId": "uuid-category-id"
}
```

### Response 201

```json
{
  "success": true,
  "data": {
    "id": "uuid-saved-image-id",
    "unsplashId": "abc123",
    "categoryId": "uuid-category-id",
    "savedAt": "2026-03-09T12:00:00Z"
  },
  "message": "Image saved successfully"
}
```

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 400 | `VALIDATION_ERROR` | Required fields missing or invalid |
| 404 | `CATEGORY_NOT_FOUND` | `categoryId` does not exist |

---

## GET /api/v1/apps

Returns all apps with their categories. Used to populate the Save to App modal.

### Response 200

```json
{
  "success": true,
  "data": {
    "apps": [
      {
        "id": "uuid-app-id",
        "name": "Nature Walls",
        "categories": [
          { "id": "uuid-cat-id", "name": "Forests" },
          { "id": "uuid-cat-id-2", "name": "Oceans" }
        ]
      }
    ]
  },
  "message": "OK"
}
```

**Note**: This endpoint returns all apps regardless of current user. It is read-only and requires authentication.

---

## Zod Schemas (backend validation)

```typescript
// GET /trending, /collections — query params
export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(30).default(20),
})

// GET /search — query params
export const SearchQuerySchema = PaginationSchema.extend({
  q: z.string().min(1, 'Search query required').max(200),
})

// POST /photos/:id/trigger-download — body
export const TriggerDownloadSchema = z.object({
  downloadLocation: z.string().url('Must be a valid URL'),
})

// POST /save — body
export const SaveImageSchema = z.object({
  unsplashId: z.string().min(1).max(50),
  imageUrl: z.string().url(),
  thumbUrl: z.string().url(),
  photographerName: z.string().min(1).max(200),
  photographerUrl: z.string().url(),
  description: z.string().max(1000).optional(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  categoryId: z.string().uuid(),
})
```
