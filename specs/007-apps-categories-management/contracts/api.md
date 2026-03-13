# API Contracts: Apps and Categories Management (SPEC 007)

All endpoints require `Authorization: Bearer <accessToken>` header.
All endpoints require admin role (`role: 'ADMIN'` in JWT payload).
All responses use the standard envelope: `{ success: boolean, data: object | null, message: string }`.

---

## Apps

### POST /api/v1/apps
Create a new app.

**Request body**:
```json
{
  "name": "My Wallpaper App",
  "description": "Optional description",
  "platform": "android"
}
```

**Validation**:
- `name`: string, 1–100 chars, required
- `description`: string, 0–500 chars, optional
- `platform`: `"android" | "ios" | "both"`, required

**Response 201**:
```json
{
  "success": true,
  "data": {
    "app": {
      "id": "uuid",
      "name": "My Wallpaper App",
      "description": "Optional description",
      "platform": "android",
      "createdAt": "ISO8601",
      "updatedAt": "ISO8601",
      "_count": { "categories": 0 }
    }
  },
  "message": "App created"
}
```

**Error responses**:
- `400 BAD_REQUEST` — validation failure
- `409 DUPLICATE_APP_NAME` — app name already exists

---

### GET /api/v1/apps
List all apps, most recently created first.

**Query params**: none

**Response 200**:
```json
{
  "success": true,
  "data": {
    "apps": [
      {
        "id": "uuid",
        "name": "My Wallpaper App",
        "description": null,
        "platform": "both",
        "createdAt": "ISO8601",
        "updatedAt": "ISO8601",
        "_count": { "categories": 3 }
      }
    ]
  },
  "message": "OK"
}
```

---

### GET /api/v1/apps/:id
Get a single app with its categories.

**Response 200**:
```json
{
  "success": true,
  "data": {
    "app": {
      "id": "uuid",
      "name": "My Wallpaper App",
      "description": null,
      "platform": "ios",
      "createdAt": "ISO8601",
      "updatedAt": "ISO8601",
      "categories": [
        { "id": "uuid", "name": "Nature", "displayOrder": 1, "createdAt": "ISO8601", "_count": { "imageAssignments": 12 } }
      ]
    }
  },
  "message": "OK"
}
```

**Error responses**:
- `404 NOT_FOUND` — app not found

---

### PATCH /api/v1/apps/:id
Update an app's name, description, or platform.

**Request body** (all fields optional, at least one required):
```json
{
  "name": "New Name",
  "description": "Updated description",
  "platform": "both"
}
```

**Response 200**:
```json
{
  "success": true,
  "data": { "app": { "id": "uuid", "name": "New Name", "platform": "both", ... } },
  "message": "App updated"
}
```

**Error responses**:
- `400 BAD_REQUEST` — validation failure
- `404 NOT_FOUND` — app not found
- `409 DUPLICATE_APP_NAME` — new name conflicts with existing app

---

### DELETE /api/v1/apps/:id
Delete an app and all its categories and images.

**Response 200**:
```json
{
  "success": true,
  "data": null,
  "message": "App deleted"
}
```

**Error responses**:
- `404 NOT_FOUND` — app not found

**Side effect**: Creates an `AuditLog` record with `action: "DELETE_APP"`.

---

## Categories

### POST /api/v1/apps/:appId/categories
Create a category within an app.

**Request body**:
```json
{
  "name": "Nature",
  "displayOrder": 1
}
```

**Validation**:
- `name`: string, 1–100 chars, required, unique within app
- `displayOrder`: integer ≥ 0, required

**Response 201**:
```json
{
  "success": true,
  "data": {
    "category": {
      "id": "uuid",
      "name": "Nature",
      "displayOrder": 1,
      "appId": "uuid",
      "createdAt": "ISO8601",
      "updatedAt": "ISO8601",
      "_count": { "imageAssignments": 0 }
    }
  },
  "message": "Category created"
}
```

**Error responses**:
- `400 BAD_REQUEST` — validation failure
- `404 NOT_FOUND` — app not found
- `409 DUPLICATE_CATEGORY_NAME` — name already exists within this app

---

### GET /api/v1/apps/:appId/categories
List all categories for an app, ordered by `displayOrder` asc, then `createdAt` asc.

**Response 200**:
```json
{
  "success": true,
  "data": {
    "categories": [
      { "id": "uuid", "name": "Nature", "displayOrder": 1, "appId": "uuid", "createdAt": "ISO8601", "_count": { "imageAssignments": 12 } }
    ]
  },
  "message": "OK"
}
```

**Error responses**:
- `404 NOT_FOUND` — app not found

---

### PATCH /api/v1/apps/:appId/categories/:categoryId
Update a category's name or displayOrder.

**Request body** (all fields optional, at least one required):
```json
{
  "name": "Cityscapes",
  "displayOrder": 2
}
```

**Response 200**:
```json
{
  "success": true,
  "data": { "category": { "id": "uuid", "name": "Cityscapes", "displayOrder": 2, ... } },
  "message": "Category updated"
}
```

**Error responses**:
- `400 BAD_REQUEST` — validation failure
- `404 NOT_FOUND` — app or category not found
- `409 DUPLICATE_CATEGORY_NAME` — name already taken within this app

---

### DELETE /api/v1/apps/:appId/categories/:categoryId
Delete a category and all its image assignments.

**Response 200**:
```json
{
  "success": true,
  "data": null,
  "message": "Category deleted"
}
```

**Error responses**:
- `404 NOT_FOUND` — app or category not found

**Side effect**: Creates an `AuditLog` record with `action: "DELETE_CATEGORY"`.

---

## Images (under categories)

### GET /api/v1/apps/:appId/categories/:categoryId/images
Paginated list of images assigned to a category.

**Query params**:
- `page`: integer ≥ 1, default 1
- `limit`: integer 1–50, default 20

**Response 200**:
```json
{
  "success": true,
  "data": {
    "images": [
      {
        "id": "uuid",
        "unsplashId": "abc123",
        "thumbUrl": "https://...",
        "imageUrl": "https://...",
        "photographerName": "John Doe",
        "photographerUrl": "https://unsplash.com/@johndoe",
        "description": null,
        "isTopRated": false,
        "width": 4000,
        "height": 3000,
        "assignedAt": "ISO8601"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "totalPages": 3
    }
  },
  "message": "OK"
}
```

**Error responses**:
- `404 NOT_FOUND` — app or category not found

---

## Images (content module extensions)

### PATCH /api/v1/content/images/:imageId
Update an image's `isTopRated` flag or move it to a different category (within the same app).

**Request body** (at least one field required):
```json
{
  "isTopRated": true,
  "categoryId": "uuid-of-target-category"
}
```

**Validation**:
- `isTopRated`: boolean, optional
- `categoryId`: UUID, optional — target category must belong to the same app as current category

**Response 200**:
```json
{
  "success": true,
  "data": {
    "image": {
      "id": "uuid",
      "isTopRated": true,
      "categoryId": "uuid",
      "unsplashId": "abc123",
      "assignedAt": "ISO8601"
    }
  },
  "message": "Image updated"
}
```

**Error responses**:
- `400 BAD_REQUEST` — validation failure
- `404 NOT_FOUND` — image not found
- `409 CROSS_APP_MOVE` — target category belongs to a different app
- `409 DUPLICATE_ASSIGNMENT` — image already exists in the target category

---

### DELETE /api/v1/content/images/:imageId
Permanently delete an image assignment.

**Response 200**:
```json
{
  "success": true,
  "data": null,
  "message": "Image deleted"
}
```

**Error responses**:
- `404 NOT_FOUND` — image not found

**Side effect**: Creates an `AuditLog` record with `action: "DELETE_IMAGE"`. No external storage deletion (images are Unsplash-hosted, not stored in Cloudinary).

---

## Error Code Reference

| Code | HTTP | Meaning |
|---|---|---|
| `DUPLICATE_APP_NAME` | 409 | App name already exists |
| `DUPLICATE_CATEGORY_NAME` | 409 | Category name already exists within app |
| `DUPLICATE_ASSIGNMENT` | 409 | Image already assigned to target category |
| `CROSS_APP_MOVE` | 409 | Target category is in a different app |
| `NOT_FOUND` | 404 | Resource does not exist |
| `BAD_REQUEST` | 400 | Validation failure |
| `UNAUTHORIZED` | 401 | No valid token |
| `FORBIDDEN` | 403 | Valid token but not ADMIN role |
