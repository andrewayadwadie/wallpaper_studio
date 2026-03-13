# API Contracts: Unsplash Topic Browser

**Branch**: `006-unsplash-topic-browser` | **Date**: 2026-03-09
**Auth**: All endpoints require `Authorization: Bearer <accessToken>`
**Envelope**: `{ success: boolean, data: T | null, message: string }`

---

## Unsplash Module: `GET /api/v1/unsplash/categories`

Returns the list of Unsplash Topics used as category chips.

### Response 200

```json
{
  "success": true,
  "data": {
    "topics": [
      {
        "id": "bo8jQKTaE0Y",
        "slug": "nature",
        "title": "Nature",
        "totalPhotos": 92400,
        "coverPhoto": {
          "urls": {
            "thumb": "https://images.unsplash.com/...",
            "regular": "https://images.unsplash.com/..."
          }
        }
      }
    ]
  },
  "message": "OK"
}
```

**Cache**: Redis `unsplash:topics` — 1-hour TTL

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 429 | `UNSPLASH_RATE_LIMITED` | Unsplash API rate limit reached |
| 502 | `UNSPLASH_UNAVAILABLE` | Upstream unreachable |

---

## Unsplash Module: `GET /api/v1/unsplash/photos`

Returns paginated photos for a given Unsplash topic.

### Query Parameters

| Param | Type | Required | Default | Max |
|-------|------|----------|---------|-----|
| `category` | string | Yes | — | — | Topic ID or slug |
| `page` | integer | No | `1` | — |
| `perPage` | integer | No | `20` | `30` |

### Response 200

```json
{
  "success": true,
  "data": {
    "photos": [
      {
        "id": "abc123",
        "description": "Mountain at dusk",
        "width": 5000,
        "height": 3333,
        "downloads": 18423,
        "urls": {
          "full": "https://images.unsplash.com/photo-abc123",
          "regular": "https://images.unsplash.com/photo-abc123?w=1080",
          "thumb": "https://images.unsplash.com/photo-abc123?w=200"
        },
        "downloadLocation": "https://api.unsplash.com/photos/abc123/download?ixid=...",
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

**Cache**: Redis `unsplash:topic:{id}:page:{n}` — 5-min TTL

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 400 | `VALIDATION_ERROR` | `category` missing or invalid |
| 429 | `UNSPLASH_RATE_LIMITED` | Rate limit reached |

---

## Unsplash Module: `GET /api/v1/unsplash/search`

Full-text search across Unsplash photos.

### Query Parameters

| Param | Type | Required | Default | Max |
|-------|------|----------|---------|-----|
| `query` | string | Yes | — | 200 chars |
| `page` | integer | No | `1` | — |
| `perPage` | integer | No | `20` | `30` |

### Response 200

```json
{
  "success": true,
  "data": {
    "photos": [ /* same UnsplashPhoto shape */ ],
    "total": 3847,
    "totalPages": 193,
    "page": 1,
    "perPage": 20
  },
  "message": "OK"
}
```

**Cache**: Redis `unsplash:search:{query}:page:{n}` — 3-min TTL

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 400 | `VALIDATION_ERROR` | `query` missing or empty |
| 429 | `UNSPLASH_RATE_LIMITED` | Rate limit reached |

---

## Unsplash Module: `GET /api/v1/unsplash/photo/:id`

Returns full details for a single Unsplash photo. Used when opening the detail modal.

### Path Parameters

| Param | Type | Description |
|-------|------|-------------|
| `id` | string | Unsplash photo ID |

### Response 200

```json
{
  "success": true,
  "data": {
    "photo": {
      "id": "abc123",
      "description": "Mountain at dusk",
      "width": 5000,
      "height": 3333,
      "downloads": 18423,
      "urls": {
        "full": "https://images.unsplash.com/photo-abc123",
        "regular": "https://images.unsplash.com/photo-abc123?w=1080",
        "thumb": "https://images.unsplash.com/photo-abc123?w=200"
      },
      "downloadLocation": "https://api.unsplash.com/photos/abc123/download?ixid=...",
      "photographer": {
        "name": "Jane Doe",
        "profileUrl": "https://unsplash.com/@janedoe"
      }
    }
  },
  "message": "OK"
}
```

**Cache**: Redis `unsplash:photo:{id}` — 5-min TTL

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 404 | `PHOTO_NOT_FOUND` | Photo ID does not exist on Unsplash |
| 429 | `UNSPLASH_RATE_LIMITED` | Rate limit reached |

---

## Unsplash Module: `POST /api/v1/unsplash/download/:id`

Registers a download with Unsplash (ToS requirement) and returns the full-resolution download URL.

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
  "data": {
    "downloadUrl": "https://images.unsplash.com/photo-abc123?force=true"
  },
  "message": "Download registered"
}
```

**Note**: If Unsplash registration fails, the endpoint still returns 200 with the full-resolution URL from the photo object. The failure is logged server-side only (FR-012).

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 400 | `VALIDATION_ERROR` | `downloadLocation` missing or not a URL |
| 429 | `UNSPLASH_RATE_LIMITED` | Rate limit reached |

---

## Content Module: `POST /api/v1/content/images`

Assigns an Unsplash photo to an app category. Creates an `ImageAssignment` record. Prevents duplicates.

### Request Body

```json
{
  "unsplashId": "abc123",
  "imageUrl": "https://images.unsplash.com/photo-abc123",
  "thumbUrl": "https://images.unsplash.com/photo-abc123?w=200",
  "photographerName": "Jane Doe",
  "photographerUrl": "https://unsplash.com/@janedoe",
  "description": "Mountain at dusk",
  "width": 5000,
  "height": 3333,
  "categoryId": "uuid-of-category",
  "isTopRated": false
}
```

### Response 201

```json
{
  "success": true,
  "data": {
    "id": "uuid-of-assignment",
    "unsplashId": "abc123",
    "categoryId": "uuid-of-category",
    "isTopRated": false,
    "assignedAt": "2026-03-09T12:00:00Z"
  },
  "message": "Image assigned successfully"
}
```

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 400 | `VALIDATION_ERROR` | Required fields missing or invalid |
| 404 | `CATEGORY_NOT_FOUND` | `categoryId` does not exist |
| 409 | `DUPLICATE_ASSIGNMENT` | Same `unsplashId` already assigned to this `categoryId` |

---

## Apps Module: `GET /api/v1/apps`

Returns all apps with their categories. Used to populate the "Add to App" panel.

### Response 200

```json
{
  "success": true,
  "data": {
    "apps": [
      {
        "id": "uuid-app",
        "name": "Nature Walls",
        "categories": [
          { "id": "uuid-cat-1", "name": "Forests" },
          { "id": "uuid-cat-2", "name": "Oceans" }
        ]
      }
    ]
  },
  "message": "OK"
}
```

---

## Zod Schemas (backend validation)

```typescript
// GET /photos — query
export const PhotosByTopicSchema = z.object({
  category: z.string().min(1, 'Category required'),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(30).default(20),
})

// GET /search — query
export const SearchPhotosSchema = z.object({
  query: z.string().min(1, 'Query required').max(200),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(30).default(20),
})

// POST /download/:id — body
export const TriggerDownloadSchema = z.object({
  downloadLocation: z.string().url('Must be a valid URL'),
})

// POST /api/v1/content/images — body
export const AssignImageSchema = z.object({
  unsplashId: z.string().min(1).max(50),
  imageUrl: z.string().url(),
  thumbUrl: z.string().url(),
  photographerName: z.string().min(1).max(200),
  photographerUrl: z.string().url(),
  description: z.string().max(1000).optional(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  categoryId: z.string().uuid(),
  isTopRated: z.boolean().default(false),
})
```
