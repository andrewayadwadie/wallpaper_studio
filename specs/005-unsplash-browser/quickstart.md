# Quickstart: Unsplash Image Browser

**Branch**: `005-unsplash-browser` | **Date**: 2026-03-09

This document describes how to exercise the Unsplash Browser feature end-to-end after implementation.

---

## Prerequisites

1. Backend running on `http://localhost:3001`
2. Frontend running on `http://localhost:5173`
3. `UNSPLASH_ACCESS_KEY` set in `backend/.env`
4. PostgreSQL migration `add_unsplash_browser_models` applied
5. At least one `App` and one `Category` seeded in the database (for Save to App flow)
6. Valid admin JWT access token

---

## Scenario 1: Browse Trending Images

**Goal**: Verify the landing view shows trending images without any search.

1. Log in as admin at `http://localhost:5173`.
2. Navigate to the **Unsplash Browser** page via the sidebar.
3. **Expected**: A grid of 20 trending Unsplash photos loads within 3 seconds.
4. Each card shows: thumbnail, photographer name.
5. Click the next page → verify page 2 loads.

**Quick API test**:
```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:3001/api/v1/unsplash/trending?page=1&perPage=20"
```

---

## Scenario 2: Search Images

**Goal**: Verify keyword search returns relevant paginated results.

1. Type `mountains` in the search bar and press Enter.
2. **Expected**: The trending grid and collections are hidden; a search result grid appears.
3. Total result count is shown (e.g., "1,482 results").
4. Navigate to page 2 → verify different images appear.
5. Clear the search bar → **Expected**: trending grid reappears.

**Quick API test**:
```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:3001/api/v1/unsplash/search?q=mountains&page=1"
```

---

## Scenario 3: Download an Image

**Goal**: Verify download triggers the ToS call and downloads the full image.

1. Click any image in any view → image detail panel opens.
2. Click **Download**.
3. **Expected**:
   - Backend fires `POST /api/v1/unsplash/photos/:id/trigger-download` silently.
   - Browser downloads the full-resolution image file.
4. Verify in server logs that the trigger call was made.

**Quick API test**:
```bash
# First get a photo's downloadLocation from /trending, then:
curl -X POST \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"downloadLocation":"https://api.unsplash.com/photos/abc123/download?ixid=..."}' \
  "http://localhost:3001/api/v1/unsplash/photos/abc123/trigger-download"
```

---

## Scenario 4: Save Image to App/Category

**Goal**: Verify an image can be saved to a specific app category.

1. Click any image → detail panel opens.
2. Click **Save to App**.
3. Select an App from the dropdown (e.g., "Nature Walls").
4. Select a Category (e.g., "Forests").
5. Click **Save**.
6. **Expected**: Success toast appears.
7. Verify in the DB:
```sql
SELECT * FROM unsplash_saved_images ORDER BY saved_at DESC LIMIT 1;
```

**Quick API test**:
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
    "width": 4000,
    "height": 6000,
    "categoryId": "<uuid-of-category>"
  }' \
  "http://localhost:3001/api/v1/unsplash/save"
```

---

## Scenario 5: Browse Collections

**Goal**: Verify collections display when no search is active.

1. Ensure search bar is empty.
2. **Expected**: Below (or instead of) trending images, a grid of Unsplash collections is shown.
3. Each collection shows: cover image, title, photo count.
4. Click a collection → **Expected**: View transitions to show that collection's photos in a paginated grid.
5. Click **Back** → returns to collections grid.

**Quick API test**:
```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:3001/api/v1/unsplash/collections?page=1"

curl -H "Authorization: Bearer <token>" \
  "http://localhost:3001/api/v1/unsplash/collections/col456/photos?page=1"
```

---

## Scenario 6: Empty State — No Apps/Categories

**Goal**: Verify the Save to App flow handles missing app data gracefully.

1. Ensure no Apps exist in the DB.
2. Click an image → detail panel opens.
3. Click **Save to App**.
4. **Expected**: Informative message: "No apps available. Please create an app and category first."

---

## Scenario 7: Rate Limit Error

**Goal**: Verify rate limit errors surface as user-friendly messages.

1. Temporarily set `UNSPLASH_ACCESS_KEY` to an invalid key.
2. Reload the Unsplash Browser page.
3. **Expected**: Error banner appears: "Image service limit reached. Please try again shortly."
4. No raw HTTP status codes or stack traces are visible.

---

## Seed Data for Testing

To test the Save to App flow, seed at least one App + Category:

```sql
INSERT INTO apps (id, name, description, created_at, updated_at)
VALUES (gen_random_uuid(), 'Nature Walls', 'Nature-themed wallpapers', NOW(), NOW());

INSERT INTO categories (id, name, app_id, created_at, updated_at)
VALUES (gen_random_uuid(), 'Forests', (SELECT id FROM apps WHERE name='Nature Walls'), NOW(), NOW());
```
