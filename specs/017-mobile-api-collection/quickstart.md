# Quickstart: Mobile API Collection & Documentation

## Prerequisites

- Backend running on `http://localhost:3001`
- PostgreSQL + Redis running (Docker or local)
- At least one app with categories and content in the database

## Scenario 1: Get App Data with Categories

```bash
# Replace APP_ID with a real app ID from your database
curl http://localhost:3001/api/v1/mobile/apps/{APP_ID}
```

**Expected**: 200 response with app metadata and categories array. Each category has `id`, `name`, `type`, `displayOrder`, and `imageCount`.

## Scenario 2: Get Category Content (Paginated)

```bash
# Get first page of content for a category
curl "http://localhost:3001/api/v1/mobile/apps/{APP_ID}/categories/{CATEGORY_ID}/content?page=1&limit=20"
```

**Expected**: 200 response with `items` array and `pagination` object. Each item has `id`, `url`, `thumbUrl`, `isTopRated`, `mediaType`, `createdAt`.

## Scenario 3: Get Category Content with Classification Filter

```bash
# Filter by classification (only for IMAGE_CLASSIFICATION categories)
curl "http://localhost:3001/api/v1/mobile/apps/{APP_ID}/categories/{CATEGORY_ID}/content?classificationId={CLASSIFICATION_ID}"
```

**Expected**: 200 response with items filtered to the specified classification. Each item includes `classificationId`, `classificationName`, `classificationThumbnailUrl`.

## Scenario 4: List Classifications

```bash
# Only works for IMAGE_CLASSIFICATION type categories
curl http://localhost:3001/api/v1/mobile/apps/{APP_ID}/categories/{CATEGORY_ID}/classifications
```

**Expected**: 200 response with `classifications` array. Each has `id`, `name`, `thumbnailUrl`, `itemCount`.

## Scenario 5: Error Cases

```bash
# Non-existent app
curl http://localhost:3001/api/v1/mobile/apps/00000000-0000-0000-0000-000000000000
# Expected: 404

# Classifications on non-IMAGE_CLASSIFICATION category
curl http://localhost:3001/api/v1/mobile/apps/{APP_ID}/categories/{IMAGES_CATEGORY_ID}/classifications
# Expected: 400
```

## Scenario 6: Postman Collection

1. Open Postman
2. Import `backend/postman/wallpaper-studio.json`
3. Set the `baseUrl` variable to `http://localhost:3001`
4. Run each folder's requests in order: Auth → Apps → Mobile
5. Verify all requests return successful responses

## Validation Checklist

- [ ] App data endpoint returns all metadata fields
- [ ] Categories include `imageCount` (sum of assignments + uploads)
- [ ] Content pagination works correctly (page, limit, total, totalPages)
- [ ] VIDEO items have `mediaType: "VIDEO"`
- [ ] IMAGE_CLASSIFICATION items include classification metadata
- [ ] Classifications endpoint returns `itemCount`
- [ ] 404 for non-existent app/category
- [ ] 400 for classifications on non-IMAGE_CLASSIFICATION category
- [ ] No authentication required for any mobile endpoint
- [ ] Postman collection imports and all requests work
