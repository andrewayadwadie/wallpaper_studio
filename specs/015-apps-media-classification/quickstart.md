# Quickstart: Enhanced Apps & Media Classification

**Feature**: `015-apps-media-classification` | **Date**: 2026-03-16

## Prerequisites

- Docker containers running (PostgreSQL on port 5434, Redis on port 6379)
- Backend running on http://localhost:3001
- Frontend running on http://localhost:5173
- Admin user authenticated (admin@example.com / Admin1234!)

## Database Migration

```bash
cd backend

# Generate the migration
npx prisma migrate dev --name apps_media_classification

# If using Docker and migration fails, apply directly:
# docker exec -i wallpaper-postgres psql -U postgres wallpaper_studio < prisma/migrations/<timestamp>_apps_media_classification/migration.sql
# npx prisma migrate resolve --applied <timestamp>_apps_media_classification

# Regenerate Prisma client (stop dev server first to avoid EPERM)
npx prisma generate
```

## Environment Variables

No new environment variables required. Existing `CLOUDINARY_*` config handles video uploads.

## Testing the Feature

### 1. App Profile Fields

```bash
# Create app with new profile fields
curl -X POST http://localhost:3001/api/v1/apps \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test App",
    "description": "Test description",
    "platform": "both",
    "about": "About this app",
    "privacyPolicy": "Our privacy policy...",
    "termsOfUse": "Our terms...",
    "androidShareLink": "https://play.google.com/store/apps/details?id=com.test",
    "iphoneShareLink": "https://apps.apple.com/app/test/id123",
    "contactEmail": "support@test.com"
  }'

# Public profile endpoint (no auth needed)
curl http://localhost:3001/api/v1/apps/<APP_ID>/profile
```

### 2. Category with Types

```bash
# Create image category
curl -X POST http://localhost:3001/api/v1/apps/<APP_ID>/categories \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Wallpapers", "displayOrder": 1, "type": "images"}'

# Create video category
curl -X POST http://localhost:3001/api/v1/apps/<APP_ID>/categories \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Live Wallpapers", "displayOrder": 2, "type": "videos"}'

# Create image classification category
curl -X POST http://localhost:3001/api/v1/apps/<APP_ID>/categories \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Themed Collection", "displayOrder": 3, "type": "image_classification"}'

# Filter categories by type
curl http://localhost:3001/api/v1/apps/<APP_ID>/categories?type=images \
  -H "Authorization: Bearer $TOKEN"
```

### 3. Classifications

```bash
# Create classification (multipart — thumbnail required)
curl -X POST http://localhost:3001/api/v1/apps/<APP_ID>/categories/<CATEGORY_ID>/classifications \
  -H "Authorization: Bearer $TOKEN" \
  -F "name=Nature" \
  -F "thumbnail=@/path/to/nature-thumb.jpg"

# List classifications
curl http://localhost:3001/api/v1/apps/<APP_ID>/categories/<CATEGORY_ID>/classifications \
  -H "Authorization: Bearer $TOKEN"

# Delete classification (cascades images)
curl -X DELETE http://localhost:3001/api/v1/apps/<APP_ID>/categories/<CATEGORY_ID>/classifications/<ID> \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Upload with Media Type

```bash
# Upload image to classification category
curl -X POST http://localhost:3001/api/v1/content/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/image.jpg" \
  -F "categoryId=<CATEGORY_ID>" \
  -F "mediaType=image" \
  -F "classificationId=<CLASSIFICATION_ID>"

# Upload video
curl -X POST http://localhost:3001/api/v1/content/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/video.mp4" \
  -F "categoryId=<VIDEO_CATEGORY_ID>" \
  -F "mediaType=video"
```

### 5. Frontend Verification

1. Navigate to http://localhost:5173/dashboard/manage
2. Create a new app — verify all profile fields are visible in the modal
3. Create categories of each type — verify type badges appear
4. For an IMAGE_CLASSIFICATION category, click "Manage Classifications"
5. Navigate to http://localhost:5173/dashboard/upload
6. Toggle between "Images" and "Videos" — verify category dropdown filters
7. Switch language to Arabic — verify RTL layout and translations

## Key Files to Modify

| Area | Files |
|------|-------|
| DB Schema | `backend/prisma/schema.prisma` |
| App CRUD | `backend/src/modules/apps/apps.{schema,service,controller,routes}.ts` |
| Category CRUD | `backend/src/modules/apps/categories.{schema,service,controller}.ts` |
| Classification CRUD | `backend/src/modules/apps/classifications.{schema,controller,service}.ts` (NEW) |
| Upload | `backend/src/modules/content/content.{schema,service,controller}.ts` |
| Upload service | `backend/src/shared/services/upload.service.ts` |
| Frontend app form | `frontend/src/features/apps-management/components/AppFormModal.tsx` |
| Frontend category form | `frontend/src/features/apps-management/components/CategoryFormModal.tsx` |
| Frontend category card | `frontend/src/features/apps-management/components/CategoryCard.tsx` |
| Frontend classification | `frontend/src/features/apps-management/components/Classification*.tsx` (NEW) |
| Frontend upload | `frontend/src/features/device-upload/components/{MediaTypeSelector,DropZone,UploadForm}.tsx` |
| Frontend API | `frontend/src/features/apps-management/api/appsManagementApi.ts` |
| Frontend upload API | `frontend/src/features/device-upload/api/uploadApi.ts` |
| i18n EN | `frontend/src/shared/i18n/locales/en/common.json` |
| i18n AR | `frontend/src/shared/i18n/locales/ar/common.json` |
