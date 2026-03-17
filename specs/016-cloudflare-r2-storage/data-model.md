# Data Model: Replace Cloudinary with Cloudflare R2

## Entity Changes

### GeneratedImage (existing — modified)

| Field | Before | After | Notes |
|-------|--------|-------|-------|
| `cloudinaryUrl` | `String` | renamed → `storageUrl` | Column: `storage_url`. Existing values preserved. |
| `cloudinaryId` | `String` | renamed → `storageId` | Column: `storage_id`. Existing values preserved. |

**Prisma schema change**:
```prisma
model GeneratedImage {
  id          String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String   @db.Uuid
  prompt      String   @db.Text
  style       String   @db.VarChar(100)
  size        String   @db.VarChar(50)
  provider    Provider
  storageUrl  String   @map("storage_url")
  storageId   String   @map("storage_id")
  aspectRatio String   @db.VarChar(10)
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("generated_images")
}
```

### UploadedImage (existing — no change)

Already uses `storageUrl` and `thumbUrl` fields. No rename needed.

### Classification (existing — no change)

Uses `thumbnailUrl` field. URLs will now point to R2 instead of Cloudinary, but the field name is already storage-agnostic.

## Migration

**Migration name**: `20260317_rename_cloudinary_to_storage`

```sql
-- Rename Cloudinary-specific columns to storage-agnostic names
ALTER TABLE "generated_images" RENAME COLUMN "cloudinaryUrl" TO "storage_url";
ALTER TABLE "generated_images" RENAME COLUMN "cloudinaryId" TO "storage_id";
```

**Rollback** (if needed):
```sql
ALTER TABLE "generated_images" RENAME COLUMN "storage_url" TO "cloudinaryUrl";
ALTER TABLE "generated_images" RENAME COLUMN "storage_id" TO "cloudinaryId";
```

## Relationships

No relationship changes. The `GeneratedImage` → `User` cascade remains unchanged.

## Data Integrity

- Existing `cloudinaryUrl` values (Cloudinary URLs) are preserved as `storageUrl` — they continue to resolve as long as the Cloudinary account remains active
- New entries will have R2 public bucket URLs in `storageUrl`
- No data migration or URL rewriting is performed
