# API Contracts: Category Media Manager

**Feature**: 020-category-media-manager
**Base**: `/api/v1`
**Auth**: every endpoint requires `[verifyToken, verifyAdmin]` — `401` unauthenticated, `403` non-admin (FR-033)
**Envelope**: every response, success or failure, is `{ success: boolean, data: object | null, message: string }`

Zod schemas live in `backend/src/modules/media/media.schema.ts` and are mirrored in `frontend/src/features/media/api/media.schemas.ts`. Types are derived with `z.infer<>` on both sides — no hand-written interfaces (constitution II).

---

## Shared schemas

```ts
const MediaSourceSchema = z.enum(['upload', 'unsplash'])

const MediaRefSchema = z.object({
  source: MediaSourceSchema,
  id: z.string().uuid(),
})

const LevelScopeSchema = z.object({
  appId: z.string().uuid(),
  categoryId: z.string().uuid(),
  classificationId: z.union([z.string().uuid(), z.literal('unassigned'), z.null()]).default(null),
})

const MediaItemSchema = z.object({
  source: MediaSourceSchema,
  id: z.string().uuid(),
  imageUrl: z.string(),
  thumbUrl: z.string(),
  title: z.string().nullable(),        // photographer name for unsplash, null for uploads
  isTopRated: z.boolean(),
  classificationId: z.string().uuid().nullable(),
  createdAt: z.string().datetime(),
})

const GroupItemSchema = z.object({
  kind: z.enum(['classification', 'unassigned']),
  id: z.string().uuid().nullable(),    // null when kind === 'unassigned'
  name: z.string().nullable(),         // null when kind === 'unassigned' — client localizes
  thumbnailUrl: z.string().nullable(),
  itemCount: z.number().int().nonnegative(),
})

const FailureSchema = z.object({
  ref: MediaRefSchema,
  reason: z.enum([
    'NOT_FOUND',              // no such record
    'WRONG_APP',              // exists but belongs to another app
    'ALREADY_IN_DESTINATION', // move collision (FR-019c)
    'IMMUTABLE_SOURCE',       // change not applicable to this source (e.g. classification on an assignment)
  ]),
})

const BulkResultSchema = z.object({
  attempted: z.number().int().nonnegative(),
  affected: z.number().int().nonnegative(),
  succeeded: z.array(MediaRefSchema),
  failed: z.array(FailureSchema),
})
```

**Selection payload** — the discriminated union used by both bulk endpoints (R5):

```ts
const SelectionSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('ids'),
    items: z.array(MediaRefSchema).min(1).max(500),
  }),
  z.object({
    mode: z.literal('level'),
    scope: LevelScopeSchema,
    exclude: z.array(MediaRefSchema).max(500).default([]),
  }),
])
```

---

## 1. `GET /api/v1/apps/:appId/categories/:categoryId/children`

Lists one level: either its media or its sub-groups. Cursor-paginated (FR-005).

**Path**: `appId` uuid, `categoryId` uuid
**Query**

| Param | Type | Default | Notes |
|---|---|---|---|
| `classificationId` | uuid \| `'unassigned'` | omitted ⇒ the category itself | Selects the level within the category |
| `cursor` | opaque base64 | omitted ⇒ first page | Malformed ⇒ `422`, never a silent reset |
| `limit` | int 1–100 | 60 | A-004 |

**200 — media level**

```jsonc
{
  "success": true,
  "message": "OK",
  "data": {
    "kind": "MEDIA",
    "level": { "id": "…", "name": "Nature", "type": "IMAGES", "classificationId": null },
    "total": 10432,
    "items": [ /* MediaItem[] */ ],
    "nextCursor": "eyJ0cyI6IjIwMjYtMDct…"   // null on the last page
  }
}
```

**200 — groups level** (`IMAGE_CLASSIFICATION`, no `classificationId`)

```jsonc
{
  "success": true,
  "message": "OK",
  "data": {
    "kind": "GROUPS",
    "level": { "id": "…", "name": "Anime", "type": "IMAGE_CLASSIFICATION", "classificationId": null },
    "total": 7,
    "items": [
      { "kind": "classification", "id": "…", "name": "Shonen", "thumbnailUrl": "https://…", "itemCount": 240 },
      { "kind": "unassigned",     "id": null, "name": null,    "thumbnailUrl": null,        "itemCount": 12 }
    ],
    "nextCursor": null
  }
}
```

The `unassigned` entry is present only when its count is > 0 (FR-027b). Groups are returned unpaginated (`nextCursor: null`) — a category holds tens of sub-categories, not thousands.

**Errors**: `404 NOT_FOUND` (app, category, or classification not found / not owned) · `422 VALIDATION_ERROR` (bad cursor, bad limit, `'unassigned'` on a non-classification category)

**Rate limit**: 240/min per user (R9)

---

## 2. `POST /api/v1/media/bulk-delete`

Deletes a selection in one operation. Records go atomically; files are reclaimed asynchronously (FR-026, FR-026a).

**Body**

```jsonc
{
  "scope": { "appId": "…", "categoryId": "…", "classificationId": null },
  "selection": { "mode": "ids", "items": [ { "source": "upload", "id": "…" } ] }
}
```

`scope` is always required — it is the ownership boundary that every ref is checked against (FR-025). When `selection.mode === 'level'`, `selection.scope` must equal `scope`, else `422`.

**200 — including partial success** (FR-022; the envelope stays `success: true`, the per-item detail lives in `data`)

```jsonc
{
  "success": true,
  "message": "Deleted 498 of 500 items",
  "data": {
    "attempted": 500,
    "affected": 498,
    "succeeded": [ { "source": "upload", "id": "…" } ],
    "failed": [ { "ref": { "source": "unsplash", "id": "…" }, "reason": "NOT_FOUND" } ]
  }
}
```

**Behaviour**
- Record deletion for the batch is a single transaction — all or none (FR-026).
- One `pending_file_deletions` row per `upload` item is written **in that same transaction**; `unsplash` items produce none (FR-026c).
- A whole-level selection is one statement regardless of level size (SC-008); the response reports the number actually affected (FR-021b).
- Refs outside `scope` are never touched and come back as `WRONG_APP`.
- Writes one audit row (`BULK_DELETE_MEDIA`) and one structured log line (FR-036, FR-037).

**Errors**: `422` (empty selection, > 500 items, > 500 exclusions, scope mismatch, unknown `source`) · `404` (scope not found) · `429` (rate limit)

**Rate limit**: 20/min per user (R9)

---

## 3. `PATCH /api/v1/media/bulk-update`

Applies shared property changes to a selection in one operation (FR-019, FR-019a).

**Body**

```jsonc
{
  "scope": { "appId": "…", "categoryId": "…", "classificationId": null },
  "selection": { "mode": "level", "scope": { … }, "exclude": [] },
  "changes": {
    "categoryId": "…",              // optional — move to another category in the same app
    "classificationId": "…" | null, // optional — move to / clear a sub-category
    "isTopRated": true              // optional — set or clear the featured flag
  }
}
```

```ts
const ChangesSchema = z.object({
  categoryId: z.string().uuid().optional(),
  classificationId: z.string().uuid().nullable().optional(),
  isTopRated: z.boolean().optional(),
}).refine(c => Object.keys(c).length > 0, { message: 'At least one field must be changed' })
```

No other property is accepted — tags, premium, and published state are out of scope (R-001). Unknown keys are stripped by Zod and never reach the service.

**200**: same `BulkResult` shape as bulk-delete.

**Behaviour**
- Empty `changes` ⇒ `422` (FR-020).
- A destination `categoryId` must belong to the same app; a destination `classificationId` must belong to the destination category — both validated **before** any row is written (FR-019b).
- Move collisions are skipped and reported as `ALREADY_IN_DESTINATION`; nothing is deleted or merged, and the rest of the batch proceeds (FR-019c/d).
- Setting a non-null `classificationId` on an `unsplash` item yields `IMMUTABLE_SOURCE` for that ref — assignments cannot carry a classification — while uploads in the same batch still succeed.
- Writes one audit row (`BULK_UPDATE_MEDIA`, `metadata.changes` present) and one structured log line.

**Errors**: `422` (no changes, > 500 items, destination not in app, classification not in destination category) · `404` (scope or destination not found) · `429`

**Rate limit**: 40/min per user (R9)

---

## 4. `GET /api/v1/health/queues` *(admin-only, supporting)*

Exposes the counted signal for unreclaimed files (FR-038, SC-013).

```jsonc
{
  "success": true,
  "message": "OK",
  "data": { "fileDeletion": { "pending": 12, "failed": 0, "oldestPendingAgeSeconds": 4 } }
}
```

No new infrastructure — the numbers come from a grouped count on `pending_file_deletions` plus a Redis failure counter.

---

## Contract test checklist

Backend (Vitest + Fastify `inject`), in `backend/src/modules/media/__tests__/media.test.ts`:

- [ ] All three endpoints return `401` unauthenticated and `403` for a non-admin token
- [ ] `children` paginates: page 2 via `nextCursor` returns no item seen on page 1, and the merge order across both sources is stable
- [ ] `children` on an `IMAGE_CLASSIFICATION` category returns `kind: 'GROUPS'` and includes `unassigned` only when its count > 0
- [ ] `children` with `classificationId='unassigned'` returns only uploads whose `classificationId` is null
- [ ] `bulk-delete` with 501 listed items ⇒ `422`
- [ ] `bulk-delete` with a mix of valid, missing, and other-app refs ⇒ `200` with the correct `succeeded` / `failed` split and reasons
- [ ] `bulk-delete` of upload items writes exactly one `pending_file_deletions` row each, in the same transaction; `unsplash` items write none
- [ ] `bulk-delete` with `mode: 'level'` and two exclusions deletes everything at the level except those two, in one statement
- [ ] `bulk-update` with empty `changes` ⇒ `422`
- [ ] `bulk-update` moving to a category in another app ⇒ `422`, and no row is modified
- [ ] `bulk-update` move that collides on `(unsplashId, categoryId)` ⇒ that ref reports `ALREADY_IN_DESTINATION`, both records survive, the rest of the batch moves
- [ ] `bulk-update` setting `classificationId` on an `unsplash` ref ⇒ `IMMUTABLE_SOURCE` for it, uploads in the same batch still succeed
- [ ] Every successful bulk operation writes exactly one audit row with accurate `attempted` / `affected` counts
- [ ] Every response body validates against its Zod schema

Frontend (Vitest + RTL), in `frontend/src/features/media/__tests__/`:

- [ ] Selection store: toggle, tri-state master control, shift-range, whole-level mode with exclusions, and the > 500-exclusion downgrade back to `ids` mode
- [ ] Selection store: clears on level change, on successful mutation, and on close
- [ ] `MediaGridItem` does not re-render when a *different* item's selection toggles
- [ ] Bulk mutation hooks: optimistic removal, rollback on error, `invalidateQueries` on success, toast on both paths
