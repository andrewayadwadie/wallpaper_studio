# Data Model: Device Image Upload

**Branch**: `008-device-image-upload` | **Date**: 2026-03-11

---

## New Prisma Model

### `UploadedImage` (new table: `uploaded_images`)

```prisma
model UploadedImage {
  id         String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId     String   @db.Uuid
  categoryId String   @db.Uuid
  storageUrl String
  thumbUrl   String
  mimeType   String   @db.VarChar(100)
  sizeBytes  Int
  isTopRated Boolean  @default(false)
  source     String   @default("upload") @db.VarChar(20)
  createdAt  DateTime @default(now())

  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  category Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)

  @@index([categoryId])
  @@index([userId])
  @@index([createdAt(sort: Desc)])
  @@map("uploaded_images")
}
```

**Field Notes**:
- `storageUrl` — public URL to retrieve the image (Cloudinary secure URL or local `/uploads/...` path)
- `thumbUrl` — same as `storageUrl` in V1 (no thumbnail generation)
- `mimeType` — stored MIME type from upload (e.g. `image/jpeg`)
- `sizeBytes` — original file size in bytes
- `source` — always `"upload"` for this feature; reserved for future extensibility
- `userId` → `User.id` (the admin who uploaded it); CASCADE delete
- `categoryId` → `Category.id`; CASCADE delete (removing a category removes its uploads)

---

## Models Modified

### `Category` (existing — add relation)

Add to `Category` model in `schema.prisma`:
```prisma
uploadedImages UploadedImage[]
```

### `User` (existing — add relation)

Add to `User` model in `schema.prisma`:
```prisma
uploadedImages UploadedImage[]
```

---

## Migration

**Migration name**: `add_uploaded_images`

Creates:
- Table `uploaded_images` with all fields above
- Foreign keys to `users(id)` and `categories(id)` with CASCADE
- Indexes on `category_id`, `user_id`, `created_at DESC`

---

## Environment Variables Added

| Variable | Type | Default | Description |
|---|---|---|---|
| `STORAGE_PROVIDER` | `"cloudinary" \| "local"` | `"cloudinary"` | Selects upload backend |
| `UPLOAD_DIR` | string | `"./uploads"` | Local filesystem upload path (dev only) |

Both added to `backend/src/shared/config/env.ts` (Zod schema) and `backend/.env.example`.

---

## Backend Service Shape

### `upload.service.ts` (new)

```typescript
export interface StorageResult {
  storageUrl: string
  thumbUrl: string
  publicId?: string   // Cloudinary public ID (omitted for local)
}

export async function storeFile(
  buffer: Buffer,
  mimeType: string,
  originalName: string,
): Promise<StorageResult>
```

- If `STORAGE_PROVIDER=cloudinary`: calls `cloudinary.uploader.upload(dataUri, { upload_preset, folder: 'uploads' })`, returns `{ storageUrl: result.secure_url, thumbUrl: result.secure_url, publicId: result.public_id }`.
- If `STORAGE_PROVIDER=local`: writes Buffer to `UPLOAD_DIR/<uuid>.<ext>`, returns `{ storageUrl: '/uploads/<filename>', thumbUrl: '/uploads/<filename>' }`.

---

## API I/O Shapes

### Request: `POST /api/v1/content/upload`

`multipart/form-data` fields:

| Field | Type | Required | Validation |
|---|---|---|---|
| `file` | binary | yes | MIME in allowed list, size ≤ 10 MB |
| `categoryId` | string | yes | UUID |
| `isTopRated` | string (`"true"/"false"`) | no | defaults `false` |

Note: `appId` is **not** sent — `categoryId` uniquely identifies the assignment. Category → App relationship is resolved server-side.

### Response: `201 Created`

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "storageUrl": "https://res.cloudinary.com/...",
    "thumbUrl": "https://res.cloudinary.com/...",
    "mimeType": "image/jpeg",
    "sizeBytes": 2048000,
    "isTopRated": false,
    "categoryId": "uuid",
    "createdAt": "2026-03-11T00:00:00.000Z"
  },
  "message": "Image uploaded successfully"
}
```

### Error Responses

| Status | Code | Condition |
|---|---|---|
| 400 | `MISSING_FILE` | No file in request |
| 415 | `UNSUPPORTED_MIME_TYPE` | MIME not in allowed list |
| 413 | `FILE_TOO_LARGE` | File > 10 MB |
| 404 | `CATEGORY_NOT_FOUND` | categoryId doesn't exist |
| 503 | `STORAGE_UNAVAILABLE` | Cloudinary/local write failed |

---

## Frontend API Shape

### `uploadApi.ts`

```typescript
export interface UploadResult {
  id: string
  storageUrl: string
  thumbUrl: string
  mimeType: string
  sizeBytes: number
  isTopRated: boolean
  categoryId: string
  createdAt: string
}

export async function uploadImage(
  file: File,
  categoryId: string,
  isTopRated: boolean,
  onProgress: (percent: number) => void,
): Promise<UploadResult>
```

---

## Manage Apps Integration

`getCategoryImages` in `backend/src/modules/apps/categories.service.ts` currently returns paginated `imageAssignments`. It will be extended to also query `uploadedImages` for the same `categoryId`, map them to a compatible `ImageSummary` shape, merge with the Unsplash results, sort by `assignedAt / createdAt DESC`, and paginate the unified list.

The `ImageSummary` interface in `frontend/src/features/apps-management/api/appsManagementApi.ts` gains no new fields — `storageUrl` maps to `imageUrl`, `thumbUrl` stays the same, `photographerName` becomes `"Device Upload"` as a synthetic value for display purposes.

**Accepted trade-off**: Mixing two table results in a single paginated query requires a `UNION` approach at the service layer (two Prisma queries + merge + slice). This is acceptable given the expected volume (uploads per category will be small).
