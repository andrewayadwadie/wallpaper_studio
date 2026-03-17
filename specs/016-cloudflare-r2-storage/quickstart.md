# Quickstart: Replace Cloudinary with Cloudflare R2

## Prerequisites

1. Cloudflare R2 bucket created with public access enabled
2. R2 API token generated with read/write permissions on the bucket
3. Docker containers running (PostgreSQL on port 5400, Redis on port 6379)

## Setup

### 1. Update environment variables

In `backend/.env`, replace Cloudinary vars with:

```env
# Remove these:
# CLOUDINARY_CLOUD_NAME=...
# CLOUDINARY_API_KEY=...
# CLOUDINARY_API_SECRET=...
# CLOUDINARY_UPLOAD_PRESET=...

# Add these:
R2_ACCOUNT_ID="your-account-id"
R2_ACCESS_KEY_ID="your-access-key-id"
R2_SECRET_ACCESS_KEY="your-secret-access-key"
R2_BUCKET_NAME="your-bucket-name"
R2_PUBLIC_URL="https://pub-<hash>.r2.dev"

# Change storage provider:
STORAGE_PROVIDER="r2"
```

### 2. Apply database migration

```bash
cd backend
# Create migration SQL and apply
docker exec -i wallpaper-postgres psql -U postgres wallpaper_studio < prisma/migrations/20260317_rename_cloudinary_to_storage/migration.sql
npx prisma migrate resolve --applied 20260317_rename_cloudinary_to_storage
npx prisma generate
```

### 3. Install new dependency

```bash
cd backend
npm install @aws-sdk/client-s3
npm uninstall cloudinary
```

### 4. Start servers

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

## Verify

### Test R2 upload (device upload)

1. Login at http://localhost:5173
2. Navigate to Device Upload
3. Upload a test image
4. Verify the returned URL starts with your R2 public domain
5. Open the URL in a new tab — image should load

### Test AI generation

1. Navigate to AI Generate
2. Generate an image with any prompt
3. Verify the image loads in the preview
4. Check generation history — image should display

### Verify Cloudinary removal

```bash
# Should return NO matches in source code
grep -ri "cloudinary" backend/src/ frontend/src/ backend/.env.example backend/package.json
```

## Key Files Changed

| File | Change |
|------|--------|
| `backend/src/shared/lib/r2.ts` | NEW: S3Client for R2 |
| `backend/src/shared/lib/cloudinary.ts` | DELETED |
| `backend/src/shared/services/upload.service.ts` | R2 PutObject replaces Cloudinary upload |
| `backend/src/shared/config/env.ts` | R2 env vars replace Cloudinary vars |
| `backend/src/modules/ai/ai.service.ts` | Uses storeFile() instead of direct cloudinary call |
| `backend/src/modules/ai/ai.repository.ts` | storageUrl/storageId replaces cloudinaryUrl/cloudinaryId |
| `backend/prisma/schema.prisma` | Column renames in GeneratedImage |
| `frontend/src/features/ai-generate/api/aiApi.ts` | cloudinaryUrl → storageUrl |
| `frontend/src/features/ai-generate/components/*.tsx` | cloudinaryUrl → storageUrl |
| `frontend/src/pages/AiGeneratePage.tsx` | cloudinaryUrl → storageUrl |
