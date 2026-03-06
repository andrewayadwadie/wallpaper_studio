# Contract: POST /api/v1/ai/generate

**Auth**: Bearer token (verifyToken) — ADMIN role required
**Cache**: Redis 5-min cache on {prompt+style+size+provider} hash

## Request

```
POST /api/v1/ai/generate
Content-Type: application/json
Authorization: Bearer <access_token>
```

### Body

```json
{
  "prompt":   "A serene mountain landscape at sunset with purple hues",
  "style":    "minimalist",
  "size":     "1080x1920",
  "provider": "gemini",
  "category": "550e8400-e29b-41d4-a716-446655440000"
}
```

| Field      | Type   | Required | Constraints |
|------------|--------|----------|-------------|
| `prompt`   | string | Yes      | 1–500 chars |
| `style`    | string | Yes      | One of: minimalist, abstract, nature, dark, neon, vintage |
| `size`     | string | Yes      | One of: 1080x1920, 1080x1080, 1920x1080, 2160x3840 |
| `provider` | string | Yes      | One of: gemini, nanoBanana |
| `category` | UUID   | No       | Valid category UUID for tagging |

## Response — 200 OK

```json
{
  "success": true,
  "data": {
    "id":           "adb9bb6f-3fb0-4252-aa2f-0b4ad8639840",
    "cloudinaryUrl": "https://res.cloudinary.com/dyjfsieex/image/upload/v1/.../generated.png",
    "prompt":       "A serene mountain landscape at sunset with purple hues",
    "style":        "minimalist",
    "size":         "1080x1920",
    "provider":     "gemini",
    "createdAt":    "2026-03-06T12:00:00.000Z",
    "cached":       false
  },
  "message": "Image generated successfully"
}
```

| Field          | Type    | Notes |
|----------------|---------|-------|
| `id`           | UUID    | DB record ID of the GeneratedImage |
| `cloudinaryUrl`| string  | Permanent HTTPS Cloudinary URL |
| `cached`       | boolean | true = returned from 5-min Redis cache, no AI call was made |

## Error Responses

| Status | Code | Condition |
|--------|------|-----------|
| 401 | UNAUTHORIZED | Missing or expired access token |
| 422 | VALIDATION_ERROR | Invalid prompt/style/size/provider |
| 429 | QUOTA_EXCEEDED | Daily limit of 50 images reached |
| 502 | AI_PROVIDER_ERROR | Gemini or Nano Banana 2 returned an error |
| 400 | CONTENT_POLICY | AI provider blocked the prompt (safety filter) |
| 502 | UPLOAD_FAILED | Cloudinary upload failed after successful generation |
| 500 | INTERNAL | Unexpected server error |

### 429 Quota Exceeded body

```json
{
  "success": false,
  "data": {
    "used": 50,
    "limit": 50,
    "resetsAt": "2026-03-07T00:00:00.000Z"
  },
  "message": "Daily generation limit of 50 images reached. Resets at midnight."
}
```

## GET /api/v1/ai/history

**Auth**: Bearer token (ADMIN)

### Query params

| Param    | Type    | Default | Notes |
|----------|---------|---------|-------|
| `page`   | integer | 1       | 1-based |
| `limit`  | integer | 20      | Max 100 |

### Response 200

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id":           "...",
        "cloudinaryUrl":"...",
        "prompt":       "...",
        "style":        "minimalist",
        "size":         "1080x1920",
        "provider":     "gemini",
        "createdAt":    "2026-03-06T12:00:00.000Z"
      }
    ],
    "total": 47,
    "page":  1,
    "limit": 20
  },
  "message": "History retrieved"
}
```

## GET /api/v1/ai/quota

**Auth**: Bearer token (ADMIN)

### Response 200

```json
{
  "success": true,
  "data": {
    "used":     12,
    "limit":    50,
    "remaining": 38,
    "resetsAt": "2026-03-07T00:00:00.000Z",
    "warning":  false
  },
  "message": "Quota retrieved"
}
```

`warning: true` when `used >= 40` (80% threshold, FR-025)
