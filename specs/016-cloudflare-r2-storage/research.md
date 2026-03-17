# Research: Replace Cloudinary with Cloudflare R2

## R1: AWS SDK for R2 Compatibility

**Decision**: Use `@aws-sdk/client-s3` (v3) to interact with R2 via the S3-compatible API.

**Rationale**: Cloudflare R2 exposes an S3-compatible endpoint. The official AWS SDK v3 is the most mature, well-documented, and widely-used S3 client for Node.js. R2 supports `PutObject`, `GetObject`, `DeleteObject`, `HeadObject`, and `ListObjectsV2` — all standard S3 operations.

**Configuration**:
```typescript
import { S3Client } from '@aws-sdk/client-s3'

const r2Client = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: r2AccessKeyId,
    secretAccessKey: r2SecretAccessKey,
  },
})
```

**Alternatives considered**:
- `@cloudflare/r2` — does not exist as an npm package for server-side use
- `minio` client — works but is less maintained and adds an unnecessary abstraction layer
- Raw HTTP with `fetch` — possible but error-prone, no retry/streaming support

## R2: Public URL Construction

**Decision**: Construct public URLs as `${R2_PUBLIC_URL}/${objectKey}` where `R2_PUBLIC_URL` is the R2 public bucket domain configured in env vars.

**Rationale**: R2 public buckets expose a domain like `https://pub-<hash>.r2.dev` or a custom domain. The object key is the path within the bucket. Combining these gives a publicly accessible URL without presigned URLs or additional API calls.

**URL pattern**: `https://pub-<hash>.r2.dev/uploads/<uuid>.<ext>`

**Alternatives considered**:
- Presigned URLs — adds complexity, URLs expire, not needed for public content
- Custom domain — better for production but requires DNS setup; the public bucket domain works for MVP

## R3: Environment Variables for R2

**Decision**: Replace 4 Cloudinary env vars with 5 R2 env vars:

| Remove | Add |
|--------|-----|
| `CLOUDINARY_CLOUD_NAME` | `R2_ACCOUNT_ID` |
| `CLOUDINARY_API_KEY` | `R2_ACCESS_KEY_ID` |
| `CLOUDINARY_API_SECRET` | `R2_SECRET_ACCESS_KEY` |
| `CLOUDINARY_UPLOAD_PRESET` | `R2_BUCKET_NAME` |
| | `R2_PUBLIC_URL` |

**Rationale**: The S3 API requires account ID (for endpoint), access key pair (for auth), bucket name (for PutObject), and the public URL base (for constructing URLs). The `STORAGE_PROVIDER` enum changes from `'cloudinary' | 'local'` to `'r2' | 'local'`.

## R4: Database Column Rename Strategy

**Decision**: Use a single Prisma migration to rename `cloudinaryUrl` → `storageUrl` and `cloudinaryId` → `storageId` in the `generated_images` table using `ALTER TABLE ... RENAME COLUMN`.

**Rationale**: `RENAME COLUMN` preserves data in-place — no data copy, no downtime, no data loss. Existing URLs (whether Cloudinary or R2) remain intact. This is the safest approach.

**Migration SQL**:
```sql
ALTER TABLE "generated_images" RENAME COLUMN "cloudinaryUrl" TO "storage_url";
ALTER TABLE "generated_images" RENAME COLUMN "cloudinaryId" TO "storage_id";
```

**Alternatives considered**:
- Add new columns + copy data + drop old columns — unnecessarily complex for a rename
- Keep old column names — creates confusing naming mismatch with new R2 storage

## R5: Upload Service Refactoring Pattern

**Decision**: Replace the Cloudinary branch in `upload.service.ts` with R2 `PutObjectCommand`. Keep the same `StorageResult` return interface.

**Rationale**: The upload service already has a clean branching pattern (`if local ... else cloudinary`). We replace the else branch with R2. The `StorageResult` interface (`storageUrl`, `thumbUrl`, `publicId`) stays unchanged — consumers don't need to know about the storage backend.

**Key implementation detail**: For R2, `thumbUrl` will be the same as `storageUrl` (R2 doesn't generate thumbnails automatically like Cloudinary). This matches the current Cloudinary behavior where `thumbUrl` is set to `result.secure_url` anyway.

## R6: AI Service Cloudinary Removal

**Decision**: Replace direct `cloudinary.uploader.upload()` call in `ai.service.ts` with `storeFile()` from the upload service.

**Rationale**: The AI service currently imports cloudinary directly and calls `cloudinary.uploader.upload()`. Instead, it should use the shared `storeFile()` function (which now routes to R2), maintaining the clean layered architecture. This also eliminates the duplicate Cloudinary import.

## R7: Frontend Field Rename Scope

**Decision**: Rename `cloudinaryUrl` → `storageUrl` in:
- `frontend/src/features/ai-generate/api/aiApi.ts` (type definition + response mapping)
- `frontend/src/features/ai-generate/components/GeneratedImagePreview.tsx` (image src)
- `frontend/src/features/ai-generate/components/GenerationHistory.tsx` (image src)
- `frontend/src/pages/AiGeneratePage.tsx` (download handler)

**Rationale**: These are the only 4 frontend files that reference `cloudinaryUrl`. The rename is a straightforward find-and-replace. No UI changes needed.

## R8: Cloudinary Package Removal

**Decision**: Remove `cloudinary` from `backend/package.json` dependencies and delete `backend/src/shared/lib/cloudinary.ts`.

**Rationale**: Once R2 is in place and all imports updated, the cloudinary package and its configuration file are dead code. Removing them reduces bundle size and eliminates confusion.

**Steps**: `npm uninstall cloudinary` then delete the lib file.
