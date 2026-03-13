# Quickstart: Unsplash Topic Browser

**Branch**: `006-unsplash-topic-browser` | **Date**: 2026-03-09

## Prerequisites

1. Backend running on `http://localhost:3001`
2. Frontend running on `http://localhost:5173`
3. `UNSPLASH_ACCESS_KEY` set in `backend/.env`
4. Migration `add_image_assignments` applied
5. At least one `App` + one `Category` seeded in the database
6. Valid admin JWT access token

---

## Scenario 1: Category Chips Load

1. Navigate to `/dashboard/unsplash` (or `/unsplash` depending on route config).
2. **Expected**: A horizontal row of topic chips loads (Nature, Architecture, Travel, etc.) within 2 seconds.
3. The first chip is pre-selected and its photos fill the grid.
4. Chips are horizontally scrollable.

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:3001/api/v1/unsplash/categories"
```

---

## Scenario 2: Browse Photos by Category

1. Click a category chip (e.g., "Architecture").
2. **Expected**: Skeleton cards appear, then a grid of architecture photos loads within 2 seconds.
3. Click "Load More" → verify new photos append below existing ones.

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:3001/api/v1/unsplash/photos?category=architecture&page=1"
```

---

## Scenario 3: Search Images

1. Type "sunset" in the search bar.
2. **Expected**: After 300ms debounce, grid replaces with search results; active category chip is deselected.
3. Clear the search bar → category view restores.
4. Type a nonsense query → empty state message shown.

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:3001/api/v1/unsplash/search?query=sunset&page=1"
```

---

## Scenario 4: View Image Detail Modal

1. Click any image card in the grid.
2. **Expected**: Detail modal opens with:
   - Full-size image (or spinner while loading)
   - Photographer name as a clickable link (opens new tab)
   - Download count
   - "Add to App" and "Download to Device" buttons

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:3001/api/v1/unsplash/photo/<photo-id>"
```

---

## Scenario 5: Assign Image to App

1. From the detail modal, click "Add to App".
2. Select an app (e.g., "Nature Walls").
3. Select a category (e.g., "Forests").
4. Toggle "Top Rated" checkbox ON.
5. Click "Confirm".
6. **Expected**: Success toast; assignment created in DB.

```bash
curl -X POST \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "unsplashId": "abc123",
    "imageUrl": "https://images.unsplash.com/photo-abc123",
    "thumbUrl": "https://images.unsplash.com/photo-abc123?w=200",
    "photographerName": "Jane Doe",
    "photographerUrl": "https://unsplash.com/@janedoe",
    "width": 5000,
    "height": 3333,
    "categoryId": "<uuid>",
    "isTopRated": true
  }' \
  "http://localhost:3001/api/v1/content/images"
```

Verify in DB:
```sql
SELECT * FROM image_assignments ORDER BY assigned_at DESC LIMIT 1;
```

---

## Scenario 6: Duplicate Assignment Prevention

1. Assign an image to a category (Scenario 5).
2. Open the same image again and try to assign to the **same** category.
3. **Expected**: "Already added to this category" message is shown; no new DB record created.

```bash
# Repeat the same curl from Scenario 5 — should return HTTP 409
```

---

## Scenario 7: Download Image

1. From the detail modal, click "Download to Device".
2. **Expected**: Browser begins downloading the full-resolution image.
3. Check server logs to confirm the Unsplash download tracking call was fired.

```bash
curl -X POST \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"downloadLocation":"https://api.unsplash.com/photos/abc123/download?ixid=..."}' \
  "http://localhost:3001/api/v1/unsplash/download/abc123"
```

---

## Scenario 8: RTL Layout

1. Switch language to Arabic.
2. Navigate to the Unsplash Browser page.
3. **Expected**:
   - Category chips scroll right-to-left
   - Search bar placeholder text is Arabic
   - Detail modal layout flips (close button on left, text right-aligned)
   - "Load More" button centered

---

## Seed Data

```sql
INSERT INTO apps (id, name, description, created_at, updated_at)
VALUES (gen_random_uuid(), 'Nature Walls', 'Nature wallpapers', NOW(), NOW());

INSERT INTO categories (id, name, app_id, created_at, updated_at)
VALUES (gen_random_uuid(), 'Forests', (SELECT id FROM apps WHERE name='Nature Walls'), NOW(), NOW());
```
