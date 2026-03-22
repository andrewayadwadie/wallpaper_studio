# API Contracts: Mobile Public Endpoints

**Base URL**: `{{baseUrl}}/api/v1/mobile`
**Authentication**: None (public endpoints)
**Rate Limiting**: Global rate limit applies (100 req/min/IP)
**Response Envelope**: `{ "success": boolean, "data": object | null, "message": string }`

---

## GET `/api/v1/mobile/apps/:appId`

**Description**: Retrieve full app data with all categories.

**Path Parameters**:
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| appId | UUID | Yes | The app identifier |

**Response 200**:
```json
{
  "success": true,
  "data": {
    "app": {
      "id": "uuid",
      "name": "My Wallpaper App",
      "description": "A collection of wallpapers",
      "platform": "both",
      "about": "About text...",
      "privacyPolicy": "Privacy policy text...",
      "termsOfUse": "Terms text...",
      "androidShareLink": "https://play.google.com/store/apps/...",
      "iphoneShareLink": "https://apps.apple.com/...",
      "contactEmail": "contact@example.com",
      "categories": [
        {
          "id": "uuid",
          "name": "Nature",
          "type": "IMAGES",
          "displayOrder": 1,
          "imageCount": 42
        },
        {
          "id": "uuid",
          "name": "Tutorials",
          "type": "VIDEOS",
          "displayOrder": 2,
          "imageCount": 15
        },
        {
          "id": "uuid",
          "name": "Animals",
          "type": "IMAGE_CLASSIFICATION",
          "displayOrder": 3,
          "imageCount": 28
        }
      ]
    }
  },
  "message": "App retrieved"
}
```

**Response 404**:
```json
{
  "success": false,
  "data": null,
  "message": "App not found"
}
```

---

## GET `/api/v1/mobile/apps/:appId/categories/:categoryId/content`

**Description**: Retrieve paginated content items for a category.

**Path Parameters**:
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| appId | UUID | Yes | The app identifier |
| categoryId | UUID | Yes | The category identifier |

**Query Parameters**:
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| page | integer | 1 | Page number (min 1) |
| limit | integer | 20 | Items per page (1-50) |
| classificationId | UUID | - | Filter by classification (IMAGE_CLASSIFICATION categories only) |

**Response 200** (IMAGES/VIDEOS category):
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "url": "https://pub-xxx.r2.dev/uploads/image.jpg",
        "thumbUrl": "https://pub-xxx.r2.dev/uploads/image.jpg",
        "isTopRated": true,
        "mediaType": "IMAGE",
        "createdAt": "2026-03-18T12:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 42,
      "totalPages": 3
    }
  },
  "message": "Content retrieved"
}
```

**Response 200** (IMAGE_CLASSIFICATION category):
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "url": "https://pub-xxx.r2.dev/uploads/cat.jpg",
        "thumbUrl": "https://pub-xxx.r2.dev/uploads/cat.jpg",
        "isTopRated": false,
        "mediaType": "IMAGE",
        "classificationId": "uuid",
        "classificationName": "Cats",
        "classificationThumbnailUrl": "https://pub-xxx.r2.dev/classifications/cats.jpg",
        "createdAt": "2026-03-18T12:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 28,
      "totalPages": 2
    }
  },
  "message": "Content retrieved"
}
```

**Response 404**:
```json
{
  "success": false,
  "data": null,
  "message": "Category not found"
}
```

---

## GET `/api/v1/mobile/apps/:appId/categories/:categoryId/classifications`

**Description**: List all classifications in an IMAGE_CLASSIFICATION category.

**Path Parameters**:
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| appId | UUID | Yes | The app identifier |
| categoryId | UUID | Yes | The category identifier (must be IMAGE_CLASSIFICATION type) |

**Response 200**:
```json
{
  "success": true,
  "data": {
    "classifications": [
      {
        "id": "uuid",
        "name": "Cats",
        "thumbnailUrl": "https://pub-xxx.r2.dev/classifications/cats.jpg",
        "itemCount": 12
      },
      {
        "id": "uuid",
        "name": "Dogs",
        "thumbnailUrl": "https://pub-xxx.r2.dev/classifications/dogs.jpg",
        "itemCount": 8
      }
    ]
  },
  "message": "Classifications retrieved"
}
```

**Response 400** (wrong category type):
```json
{
  "success": false,
  "data": null,
  "message": "Classifications are only available for IMAGE_CLASSIFICATION categories"
}
```

**Response 404**:
```json
{
  "success": false,
  "data": null,
  "message": "Category not found"
}
```
