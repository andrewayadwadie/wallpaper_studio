# Phase 1 Data Model: Category Media Manager Modal

**Feature**: 020-category-media-manager
**Date**: 2026-07-27

Prisma (`backend/prisma/schema.prisma`) remains the authoritative definition of entity fields, per constitution II. This document records what changes, what is only read, and the rules the service layer enforces on top.

---

## 1. Existing entities — read only, unchanged shape

### `App`
Ownership root. Every request resolves `appId → categoryId → classificationId` server-side; the client's claim about ownership is never trusted (FR-025).

### `Category`
| Field | Notes for this feature |
|---|---|
| `id`, `name`, `appId` | Breadcrumb label and ownership check |
| `type` | `IMAGES` \| `VIDEOS` \| `IMAGE_CLASSIFICATION`. Decides the level kind — see §4 |
| `_count.uploadedImages`, `_count.imageAssignments` | Existing aggregate used for the header total |

`IMAGE_CLASSIFICATION` renders groups; `IMAGES` and `VIDEOS` render media.

### `Classification` (the spec's "sub-category")
| Field | Notes |
|---|---|
| `id`, `name`, `thumbnailUrl` | Card label and cover (A-008) |
| `categoryId` | Parent; no self-relation, so content is one level deep (R-002) |
| `uploadedImages` | Only uploads can carry a classification — assignments cannot |

### `UploadedImage` — media source `upload`
| Field | Role |
|---|---|
| `id` | Half of the media ref |
| `categoryId`, `classificationId` (nullable) | Level membership. `classificationId = null` inside an `IMAGE_CLASSIFICATION` category ⇒ the item belongs to the **Unassigned** bucket (FR-027a) |
| `storageUrl`, `thumbUrl` | Grid rendering; `storageUrl` is the input to key derivation (R4) |
| `isTopRated` | The bulk-editable featured flag |
| `createdAt` | Cursor timestamp |

Owns a stored file. Deletion produces an outbox row.

### `ImageAssignment` — media source `unsplash`
| Field | Role |
|---|---|
| `id` | Half of the media ref |
| `categoryId` | Level membership. Never carries a classification, so an assignment can never appear inside a sub-category level |
| `imageUrl`, `thumbUrl` | Grid rendering — remote Unsplash URLs |
| `isTopRated` | Bulk-editable featured flag |
| `unsplashId` | Participates in `@@unique([unsplashId, categoryId])` — the collision source (R6) |
| `assignedAt` | Cursor timestamp |

Owns **no** stored file. Deletion never produces an outbox row (FR-026c).

---

## 2. New entity — `PendingFileDeletion`

The transactional outbox that makes file cleanup durable (FR-026a/b).

| Field | Type | Rules |
|---|---|---|
| `id` | uuid, pk | |
| `storageKey` | text | Derived from `storageUrl` at delete time and frozen (R4) |
| `provider` | enum `R2 \| LOCAL` | Captured from `env.STORAGE_PROVIDER` at enqueue time so a later config change cannot misroute an old row |
| `sourceMediaId` | uuid | The deleted `UploadedImage.id`; forensic only — no FK, the row is gone |
| `status` | enum `PENDING \| DONE \| FAILED` | Default `PENDING` |
| `attempts` | int, default 0 | Incremented per try; exhaustion at 5 flips status to `FAILED` |
| `lastError` | text, nullable | Truncated provider error message |
| `createdAt` | timestamp | Sweep uses this to re-enqueue stragglers |
| `updatedAt` | timestamp | |

**Indexes**: `(status, createdAt)` for the sweep and the counted signal.

**Lifecycle**:

```
                 ┌─ delete succeeds ──────────────► DONE (row retained briefly, then prunable)
PENDING ─ worker ┤
                 └─ delete fails ──► attempts++ ──► PENDING (retry, exp. backoff)
                                          │
                                          └─ attempts = 5 ──► FAILED (counted, logged, orphan discoverable)
```

**Invariants**
- A row is written **inside the same transaction** as the media row delete. Never before, never after.
- A `FAILED` row never resurrects the deleted media record (FR-026b).
- Only `source = 'upload'` items produce rows.
- Under `STORAGE_PROVIDER=local`, a missing file counts as success — it was already reclaimed.

---

## 3. Modified entity — `AuditLog`

| Change | Reason |
|---|---|
| Add `metadata Json?` (nullable) | FR-037: one durable row per bulk operation carrying counts and affected refs. The existing single `resourceId` cannot express a 412-item operation |

For a bulk operation: `resourceType = 'media_bulk'`, `resourceId = <categoryId>`, `action ∈ { 'BULK_DELETE_MEDIA', 'BULK_UPDATE_MEDIA' }`, and `metadata` holds:

```jsonc
{
  "scope":     { "appId": "…", "categoryId": "…", "classificationId": null },
  "mode":      "ids" | "level",
  "attempted": 500,
  "affected":  498,
  "failed":    2,
  "refs":      [{ "source": "upload", "id": "…" }],   // affected refs, capped
  "changes":   { "isTopRated": true }                  // bulk-update only; never present on delete
}
```

`refs` is capped at 1,000 entries; beyond that the array is truncated and a `refsTruncated: true` flag is set — the counts stay exact. No credentials, tokens, or full request payloads are ever written (FR-039).

**Backward compatibility**: nullable column, so every existing `createAuditLog` call site keeps working unchanged; the helper gains an optional fifth parameter.

---

## 4. Derived (non-persisted) concepts

These exist only in the API contract and the frontend store. Nothing is created in the database for them.

### `LevelScope`
Identifies which level a request addresses.

```ts
{ appId: string; categoryId: string; classificationId: string | null | 'unassigned' }
```

| `classificationId` | Means |
|---|---|
| `null` | The category itself. For `IMAGES`/`VIDEOS` this is the media level; for `IMAGE_CLASSIFICATION` it is the groups level |
| a uuid | That sub-category's media |
| `'unassigned'` | Uploads in this category with `classificationId IS NULL` — the virtual bucket (FR-027a) |

**Validation rules** (service layer):
- The category must belong to the app, else `404 NOT_FOUND` — never `403`, to avoid leaking existence across apps.
- A uuid `classificationId` must belong to the category, else `404`.
- `'unassigned'` is only valid when the category type is `IMAGE_CLASSIFICATION`, else `422`.

### `MediaRef`

```ts
{ source: 'upload' | 'unsplash'; id: string /* uuid */ }
```

Identity of every media item everywhere in this feature (FR-018a). Frontend key: `` `${source}:${id}` ``.

### `LevelKind`
`'MEDIA' | 'GROUPS'` — what the level renders. Derived: `IMAGE_CLASSIFICATION` with `classificationId === null` ⇒ `GROUPS`; everything else ⇒ `MEDIA`. The client renders from this field, never from path depth (FR-031a).

### `Cursor`
Opaque base64 of `{ ts: ISO-8601, source: 'upload' | 'unsplash', id: uuid }`. Ordering key is `(ts DESC, source ASC, id ASC)`. Opaque so the encoding can change without a contract break; malformed cursors are a `422`, never a silent reset to page one.

### `GroupItem` (a card in a `GROUPS` level)

```ts
{ kind: 'classification' | 'unassigned'; id: string | null; name: string | null;
  thumbnailUrl: string | null; itemCount: number }
```

`kind: 'unassigned'` has `id: null` and `name: null` — the client supplies the localized label. It is omitted entirely when `itemCount === 0` (FR-027b).

### `Selection` (frontend only, `useMediaSelectionStore`)

```ts
| { mode: 'ids';   keys: Set<string> }
| { mode: 'level'; scope: LevelScope; excluded: Set<string>; levelTotal: number }
```

Transient. Cleared on level change, successful bulk operation, and dialog close (FR-015). When `mode: 'level'` and `excluded.size` would exceed 500, the store converts back to `mode: 'ids'` so the request payload stays bounded (R5).

---

## 5. Required indexes (migration)

| Table | Index | Why |
|---|---|---|
| `uploaded_images` | `(category_id, created_at DESC, id)` | Keyset page for a category-level media grid |
| `uploaded_images` | `(category_id, classification_id, created_at DESC, id)` | Keyset page for a sub-category level and for the Unassigned bucket |
| `image_assignments` | `(category_id, assigned_at DESC, id)` | Keyset page for the assignment half of the union |
| `pending_file_deletions` | `(status, created_at)` | Sweep query and the counted signal |

Existing single-column indexes (`category_id`, `created_at DESC`) cannot serve the scope filter and the keyset predicate together, which is what makes SC-004 achievable.

---

## 6. Migration summary

One migration, `<timestamp>_media_manager`:

1. `CREATE TYPE` for the outbox `provider` and `status` enums.
2. `CREATE TABLE pending_file_deletions` + its index.
3. `ALTER TABLE audit_logs ADD COLUMN metadata JSONB NULL`.
4. Three `CREATE INDEX` statements on the two media tables.

No existing column is altered or dropped; no data backfill is required. On a large `uploaded_images` table the index creation is the only slow step — acceptable for a dashboard-only deployment, and `CONCURRENTLY` is available if the production table proves large enough to matter.
