# Research: Unsplash Image Browser

**Branch**: `005-unsplash-browser` | **Date**: 2026-03-09

---

## Decision 1: Unsplash SDK vs. Raw HTTP

**Decision**: Use the `unsplash-js` npm package (`npm install unsplash-js`) for all Unsplash API calls on the backend.

**Rationale**: `unsplash-js` is the official Unsplash JavaScript SDK. It provides full TypeScript types for all response shapes (photos, collections, users), wraps all required endpoints with typed methods, and handles the `Authorization: Client-ID <key>` header automatically. Raw HTTP would require manual type definitions and header management.

**Alternatives considered**:
- `node-fetch` + raw HTTP: More verbose, no types, error-prone header management — rejected.
- `axios` directly to Unsplash: Same drawbacks as raw HTTP — rejected.

**Usage pattern** (Node.js server context):
```typescript
import { createApi } from 'unsplash-js'
import fetch from 'node-fetch'

const unsplash = createApi({
  accessKey: env.UNSPLASH_ACCESS_KEY,
  fetch: fetch as unknown as typeof globalThis.fetch,
})
```

---

## Decision 2: App & Category Data Model

**Decision**: Add new `App` and `Category` Prisma models as foundational entities for this feature. `UnsplashSavedImage` will reference `Category`.

**Rationale**: The spec's "Save to App" flow requires selectable App/Category pairs. These models don't exist in the current schema. Rather than using plain strings (which lose referential integrity), proper DB relations allow future features (e.g., SPEC 006) to reuse the same App/Category structure without migration rework.

**Alternatives considered**:
- Store app/category as plain text strings on `UnsplashSavedImage`: Simpler, but no referential integrity, cannot list available options from DB, and blocks future use — rejected.
- Separate SPEC for App/Category creation: Blocks this feature from being releasable — rejected.

---

## Decision 3: Image Storage Model

**Decision**: Store Unsplash image references as URLs only — no re-upload to Cloudinary. Confirmed by clarification Q2.

**Rationale**: Unsplash's CDN is stable and designed for persistent URLs (they provide `raw`, `full`, `regular`, `small`, `thumb` variants). Avoiding re-upload reduces implementation complexity, eliminates Cloudinary storage costs for external content, and respects Unsplash ToS which encourages direct serving from their CDN.

**Accepted tradeoff**: If Unsplash discontinues an image, the saved URL will 404. This is an accepted risk for a demo/admin tool.

---

## Decision 4: Backend Caching Strategy

**Decision**: Cache Unsplash API responses in Redis with short TTLs to stay within the 50 req/hour demo rate limit.

**Rationale**: The Unsplash demo tier allows only 50 requests/hour. Without caching, rapid page reloads or multiple admin sessions would exhaust the quota instantly.

**Cache keys and TTLs**:
| Endpoint | Redis Key Pattern | TTL |
|----------|-------------------|-----|
| Trending photos | `unsplash:trending:page:{n}` | 5 min |
| Search results | `unsplash:search:{query}:page:{n}` | 3 min |
| Collections list | `unsplash:collections:page:{n}` | 10 min |
| Collection photos | `unsplash:collection:{id}:page:{n}` | 5 min |

**Alternatives considered**:
- No caching: Too risky given 50 req/hour limit — rejected.
- Longer TTLs (1 hour+): Makes the browse experience feel stale; trending content would never feel fresh — rejected.

---

## Decision 5: Unsplash Download Trigger (ToS Compliance)

**Decision**: Fire `unsplash.photos.trackDownload({ downloadLocation })` from the backend when a user initiates a download. Confirmed by clarification Q3.

**Rationale**: This is **required by Unsplash API Terms of Service**. Each photo object returned by the API contains a `links.download_location` URL. When a user downloads an image, the backend must call that URL to register the download with Unsplash (for photographer attribution tracking). Failure to comply can result in API key revocation.

**Implementation**: The frontend passes the `downloadLocation` string (from the photo object) in the trigger request body. The backend calls Unsplash's endpoint fire-and-forget (does not block the download response).

---

## Decision 6: Route Prefix

**Decision**: Register Unsplash module at `/api/v1/unsplash`.

**Rationale**: Consistent with existing module prefixes (`/api/v1/ai`, `/api/v1/auth`). Self-contained and clearly scoped.

---

## Decision 7: App/Category API Endpoint Scope

**Decision**: Add a lightweight `GET /api/v1/apps` endpoint (within the unsplash module for now, or a new minimal `apps` module) that returns the list of apps with their categories for the Save to App modal.

**Rationale**: The Save to App modal needs to populate dropdowns from real DB data. A simple read endpoint is sufficient for this feature. Full App/Category CRUD can be built in a future spec.

**Alternatives considered**:
- Hardcode app/category options: Makes the feature useless in production — rejected.
- Build full App CRUD as part of this spec: Out of scope, increases complexity significantly — deferred.

---

## Decision 8: Unsplash Rate Limit Error Handling

**Decision**: When Unsplash returns HTTP 403 (rate limit exceeded), the backend catches it and returns a typed `AppError` with code `UNSPLASH_RATE_LIMITED` and HTTP 429. Frontend shows a toast: "Image service limit reached. Please try again shortly."

**Rationale**: Raw 403 propagation would confuse users. A 429 response with a clear message matches the existing error envelope pattern and the spec's FR-010.

---

## Decision 9: Pagination Parameters

**Decision**: Default `perPage=20`, max `perPage=30` (Unsplash API maximum). Page numbers are 1-based.

**Rationale**: Unsplash API enforces a maximum of 30 per page. 20 is a good default that fits most screens without overwhelming the layout. The frontend will clamp any request above 30.

---

## New Environment Variable Required

| Variable | Value | Location |
|----------|-------|----------|
| `UNSPLASH_ACCESS_KEY` | `FA_n5CothMOw9XWQnycVOg8GPJkOkF86h4aYg96zAW4` | `backend/.env` |

> **Note**: The Unsplash Secret Key is NOT needed for read-only API access. The Access Key alone is sufficient. The secret key would only be needed for OAuth user authentication, which is out of scope.
