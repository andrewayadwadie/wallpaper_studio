# Research: Unsplash Topic Browser

**Branch**: `006-unsplash-topic-browser` | **Date**: 2026-03-09

---

## Decision 1: Unsplash Topics API for Category Chips

**Decision**: Use the Unsplash Topics API (`GET /api.unsplash.com/topics`) for category chips, not the Collections API used in SPEC 005.

**Rationale**: Unsplash Topics are curated editorial channels (Nature, Architecture, Travel, Fashion, etc.) — exactly what "category tabs" in the feature description implies. They are more stable, fewer in number (~20 topics vs thousands of collections), and have consistent cover photos and titles. The Topics API returns `id`, `title`, `slug`, `total_photos`, and `cover_photo`.

**Photos by topic**: `GET /api.unsplash.com/topics/:id_or_slug/photos?page=N&per_page=20`

**Alternatives considered**:
- Collections API (SPEC 005): Thousands of user-generated collections — not suitable for chip tabs, too many to display — rejected.
- Editorial feed (`/photos?order_by=editorial`): No topic filtering — rejected.

---

## Decision 2: Content Module for Image Assignment

**Decision**: Create a new `backend/src/modules/content/` module housing `POST /api/v1/content/images`. This is separate from the `unsplash` module, reflecting its different concern: persisting assigned content vs. proxying external API calls.

**Rationale**: Clean separation per constitution principle I (layered architecture). The `unsplash` module is a proxy layer; `content` is a persistence layer. Future features (e.g., manually uploaded images, AI-generated images assigned to apps) can reuse the `content` module.

**Alternatives considered**:
- Adding the endpoint to the `unsplash` module: Breaks separation of concerns — the unsplash module would mix proxy and persistence concerns — rejected.
- Reusing SPEC 005's `POST /api/v1/unsplash/save`: Different data shape (`isTopRated` flag, no `referenceId`), different module ownership — rejected.

---

## Decision 3: Duplicate Prevention Strategy

**Decision**: Enforce uniqueness at the database level with a `@@unique([unsplashId, categoryId])` constraint on the `ImageAssignment` model. The service layer catches the Prisma `P2002` unique constraint error and maps it to `AppError(409, 'DUPLICATE_ASSIGNMENT')`. The frontend detects 409 and displays "Already added to this category."

**Rationale**: Database-level constraints are the safest guard — they prevent duplicates even under concurrent requests. The Prisma P2002 error code is deterministic and easy to detect. Confirmed by clarification Q2.

**Alternatives considered**:
- Application-level check only (SELECT before INSERT): Race condition window — rejected.
- Allow duplicates: Rejected by clarification.

---

## Decision 4: Load More Pagination (Page-Number Based)

**Decision**: Use page-number pagination (`page=1, 2, 3...`) matching the Unsplash API convention. The frontend maintains a `currentPage` counter and appends results to a cumulative list. "Load More" button triggers the next page fetch.

**Rationale**: Unsplash API uses 1-based page numbers for all list endpoints. Matching this convention avoids any mapping layer. The "Load More" button pattern (vs infinite scroll) is more accessible and reliable — it doesn't fire unintentionally on scroll.

**Page size**: 20 per page (Unsplash default, within 30 max).

**Alternatives considered**:
- Cursor-based: Not supported by Unsplash API — rejected.
- Infinite scroll: Accessibility concerns, harder to implement reliably — deferred as optional enhancement per spec assumption.

---

## Decision 5: Single Photo Detail Endpoint

**Decision**: Add `GET /api/v1/unsplash/photo/:id` to the `unsplash` module. This calls `unsplash.photos.get({ photoId })` and returns the full photo object including `download_location` (needed for the download trigger).

**Rationale**: The image card thumbnail (from the grid) shows limited data. The detail modal needs the full-resolution URL, description, and `download_location` for the ToS trigger. Fetching on modal open avoids passing large objects through click handlers.

**Caching**: Cache individual photos under `unsplash:photo:{id}` with a 5-min TTL — photo details change rarely.

---

## Decision 6: Download Flow

**Decision**: Two-step process entirely server-side:
1. Frontend calls `POST /api/v1/unsplash/download/:id` with the `downloadLocation` from the photo object.
2. Backend calls `unsplash.photos.trackDownload({ downloadLocation })` fire-and-forget; returns the full-res download URL.
3. Frontend receives the URL and programmatically triggers a browser download via `<a href="{url}" download>`.

**Rationale**: Matches Unsplash ToS requirement. If registration fails (step 2), per FR-012 the download URL is still returned and the file download proceeds — the failure is logged server-side only.

**Alternatives considered**:
- Frontend calling Unsplash download endpoint directly: Exposes API key — rejected (FR-014).

---

## Decision 7: Relationship with SPEC 005 Models

**Decision**: SPEC 006 defines its own `ImageAssignment` entity (with `isTopRated` field and unique constraint). The `App` and `Category` models introduced in SPEC 005 are **shared prerequisites** — SPEC 006 assumes they exist (created in SPEC 005 migration).

**Rationale**: `UnsplashSavedImage` (SPEC 005) lacks the `isTopRated` flag and the unique constraint. Rather than retrofitting 005's model, a separate `ImageAssignment` entity is cleaner and purpose-built for this spec's requirements.

**If SPEC 005 runs first**: The `apps` and `categories` tables already exist; SPEC 006 only adds `image_assignments`.
**If SPEC 006 runs first**: Must also create `apps` and `categories` tables in the migration.

---

## Decision 8: Redis Caching Strategy

**Decision**: Cache Unsplash API responses in Redis:

| Endpoint | Key | TTL |
|----------|-----|-----|
| Topics list | `unsplash:topics` | 1 hour |
| Photos by topic | `unsplash:topic:{id}:page:{n}` | 5 min |
| Search results | `unsplash:search:{q}:page:{n}` | 3 min |
| Single photo | `unsplash:photo:{id}` | 5 min |

**Rationale**: Topics change rarely (1-hour TTL safe). Search and photo-by-topic are user-driven and can be shorter. Caching protects against the 50 req/hour demo rate limit.

---

## New Environment Variable Required

| Variable | Value | Notes |
|----------|-------|-------|
| `UNSPLASH_ACCESS_KEY` | `FA_n5CothMOw9XWQnycVOg8GPJkOkF86h4aYg96zAW4` | Already added in SPEC 005 if implemented first |

---

## Postman Collection

The feature description explicitly requests adding these 5 new routes to the Postman collection at `backend/postman/wallpaper-studio.json`:
- `GET /api/v1/unsplash/categories`
- `GET /api/v1/unsplash/photos?category=&page=&perPage=`
- `GET /api/v1/unsplash/search?query=&page=&perPage=`
- `GET /api/v1/unsplash/photo/:id`
- `POST /api/v1/unsplash/download/:id`
- `POST /api/v1/content/images`
