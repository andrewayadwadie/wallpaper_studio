# Phase 0 Research: Category Media Manager Modal

**Feature**: 020-category-media-manager
**Date**: 2026-07-27

All Technical Context unknowns are resolved below. The five scope questions were already settled in the spec's Clarifications session; this document covers the technical decisions that follow from them, each grounded in the existing codebase.

---

## R1. Cursor pagination across two media tables

**Decision**: Keyset (cursor) pagination over the union of `uploaded_images` and `image_assignments`, sorted by `(timestamp DESC, source ASC, id ASC)`. The cursor is an opaque base64 string encoding that exact triple. Each page fetches `limit + 1` rows from **each** table with a `WHERE (ts, id) < cursor` predicate, merge-sorts the two result sets in the service, and truncates to `limit`.

**Rationale**:
- The current `getCategoryImages` (`backend/src/modules/apps/categories.service.ts:90`) loads *every* row from both tables into memory and then `.slice()`s. On a 10,000-item category that is two full table scans per page — precisely what FR-005 and SC-004 forbid. The new endpoint must not reuse it.
- Offset pagination over a merged set is unstable: deleting items mid-scroll shifts every later page, causing skipped or duplicated tiles. Bulk delete makes that shift routine rather than rare, so keyset is the correct fit.
- Fetching `limit + 1` from each side guarantees the merged page is complete: no row from either table can be missed, because any row that would sort into the page window is within the first `limit + 1` of its own table.
- `source` in the tiebreak keeps ordering deterministic when an upload and an assignment share a timestamp, which matters for shift-range selection and for `nextCursor` correctness.

**Alternatives considered**:
- *Offset/limit over the merged array (today's approach)* — rejected: unbounded memory, unstable under concurrent deletes.
- *A single SQL `UNION ALL` view with `$queryRaw`* — rejected: the constitution forbids raw SQL outside migrations, and Prisma cannot type the result without hand-written types.
- *A materialized `media_items` table unifying both sources* — rejected: a large migration and a dual-write burden on every existing upload/assign path, far beyond this feature's scope.

**Index requirement**: `uploaded_images (category_id, created_at DESC, id)`, `uploaded_images (category_id, classification_id, created_at DESC, id)`, and `image_assignments (category_id, assigned_at DESC, id)`. Existing indexes are single-column and cannot serve the keyset predicate plus the scope filter together.

---

## R2. Identifying a media item across two stores

**Decision**: Every reference is the object `{ source: 'upload' | 'unsplash', id: string }`. It appears identically in list responses, bulk request bodies, exclusion lists, and per-item failure reports. The frontend derives a string key `` `${source}:${id}` `` purely for `Set` membership and React keys.

**Rationale**:
- Resolves clarification Q2. Both tables use `gen_random_uuid()` so a bare id is *probably* unique, but "probably" is not a contract — and only uploads own an R2 object (FR-026c), so the delete path needs the source anyway.
- Zod validates the source as a two-value enum at the boundary, so an unrecognised source is a 422 before any query runs (FR-018b), rather than a "not found" discovered mid-batch.
- The existing `getCategoryImages` already returns a `source: 'unsplash' | 'upload'` discriminator on each item, so the frontend model is a narrowing of what the UI already receives — not a new concept.

**Alternatives considered**:
- *Bare ids, probe both tables* — rejected: two lookups per item on a 500-item batch, and an absent id cannot be distinguished from a wrong-source id.
- *Prefixed single string (`upl_…`)* — rejected: prefix parsing becomes load-bearing in the store, the API layer, and the repository; a malformed prefix fails deep instead of at validation.

---

## R3. Durable file cleanup — transactional outbox, then BullMQ

**Decision**: `media.repository.bulkDelete()` runs one `prisma.$transaction` that (a) deletes the selected rows and (b) inserts one `pending_file_deletions` row per upload-sourced item, carrying its derived storage key. After the transaction commits, the service enqueues a BullMQ job that processes the pending rows. A periodic sweep re-enqueues any `PENDING` row older than a few minutes.

**Rationale**:
- FR-026a demands that a crash never loses a pending deletion. Only a write inside the same transaction as the row delete gives that guarantee — a post-commit enqueue has a window where the records are gone and the job was never created.
- The outbox row is also the answer to FR-026b and SC-013: `status` ∈ `PENDING | FAILED`, so "how many files are unreclaimed" is a `COUNT` rather than a log grep.
- BullMQ is explicitly listed in the constitution's approved stack ("Redis 7+ — Sessions, rate-limit, BullMQ queues"), so no amendment is needed, and Redis is already a hard dependency (`shared/lib/redis.ts`).
- Retries: `attempts: 5` with exponential backoff (2 s base, ~30 s cap). On exhaustion the row flips to `FAILED` and a counter increments — the deleted record is never resurrected (FR-026b).

**Alternatives considered**:
- *Enqueue after commit, no outbox* — rejected: loses deletions on crash, violating FR-026a outright.
- *Delete R2 objects inline after commit* — rejected by clarification Q3 (option B) and by SC-010: a 500-item batch would hold the request open for hundreds of object deletes.
- *Periodic orphan sweep only* — rejected by clarification Q3 (option C); also needs a way to know which keys are orphaned, which is the outbox table again.

**R2 batching**: `DeleteObjectsCommand` accepts up to 1,000 keys per call, so a 500-item batch is one S3 API call. `STORAGE_PROVIDER=local` deletes from `env.UPLOAD_DIR` instead; a missing file is treated as success (already reclaimed).

---

## R4. Deriving the storage key from a stored URL

**Decision**: A new `shared/services/storage.service.ts` exposes `deriveStorageKey(storageUrl)` — strips the `env.R2_PUBLIC_URL` prefix for R2, or the `/uploads/` prefix for local — and `deleteObjects(keys)`. The derived key is computed once, at delete time, and persisted on the outbox row so the worker never re-derives it.

**Rationale**: `uploaded_images` stores only `storageUrl` (`storage_url`); there is no key column (`backend/prisma/schema.prisma:142`). `upload.service.storeFile` builds the URL as `${R2_PUBLIC_URL}/${key}`, so the inverse is exact and lossless. Persisting the derived key means a later change to `R2_PUBLIC_URL` cannot strand queued deletions.

**Alternatives considered**:
- *Add a `storageKey` column and backfill* — better long-term, but a backfill across existing rows is out of scope; derivation is deterministic for every row written by the current uploader.
- *Derive inside the worker from the URL* — rejected: the row is already deleted by then, so the URL would have to be carried anyway; carrying the key is strictly simpler.

---

## R5. Whole-level selection as a server-side filter

**Decision**: Bulk request bodies are a discriminated union on `mode`:
`{ mode: 'ids', items: MediaRef[] }` (≤ 500) or `{ mode: 'level', scope: LevelScope, exclude: MediaRef[] }` (≤ 500 exclusions). `LevelScope` is `{ appId, categoryId, classificationId: string | null | 'unassigned' }`.

**Rationale**:
- Clarification Q1 (option B) requires that selecting a whole level never sends every item's identity, and SC-008 requires exactly one round trip for it.
- The server resolves `mode: 'level'` to a `WHERE` clause, so a 10,000-item level is one statement instead of 20 batched requests carrying 10,000 refs.
- Exclusions are capped at 500 for the same reason inclusions are: the payload stays bounded. Deselecting more than 500 items out of a whole-level selection is a degenerate case; the UI switches back to `ids` mode when the exclusion count would exceed the cap.
- FR-021b (act on contents at execution time) falls out naturally — the filter is evaluated when the statement runs.

**Alternatives considered**:
- *Always send ids* — rejected by Q1 and SC-008.
- *A saved server-side "selection" resource* — rejected: introduces selection lifetime, expiry, and cleanup for no benefit at this scale.

---

## R6. Bulk move collision handling

**Decision**: `image_assignments` has `@@unique([unsplashId, categoryId])`. On a move, the repository pre-reads which `(unsplashId, destinationCategoryId)` pairs already exist, excludes those refs from the update, and returns them as `alreadyInDestination` outcomes. `uploaded_images` has no such constraint and never collides.

**Rationale**: Clarification Q4 (option A) — skip the collider, keep the batch. A pre-read is one indexed query on the unique key, cheaper and more predictable than catching `P2002` per row, which Prisma's `updateMany` cannot attribute to a specific row anyway.

**Alternatives considered**:
- *Catch `P2002` on `updateMany`* — rejected: `updateMany` aborts the whole statement on the first violation and does not report which row caused it.
- *Per-row `update` in a loop with try/catch* — rejected: 500 round trips, violating FR-018 and SC-008.

---

## R7. Keeping a 1,000-tile grid responsive

**Decision**: `MediaGridItem` is wrapped in `React.memo`; each tile subscribes to exactly its own selection bit via `useMediaSelectionStore(s => s.isSelected(key))`. The store keeps `Set<string>` for `ids` mode and `Set<string>` of exclusions for `level` mode, replacing the Set instance on each mutation so the selector's referential comparison stays correct. The grid container never re-renders on selection change — only the toolbar (counter) and the two tiles whose bits flipped.

**Rationale**:
- SC-003 sets a 100 ms budget for a toggle at 1,000+ tiles. Passing `selectedIds` down as a prop would re-render every tile per toggle; a per-item selector re-renders one.
- A `Set` gives O(1) membership; an array gives O(n) per tile per render, i.e. O(n²) per toggle.
- Shift-range needs the loaded item order, which lives in the query cache, not the store — the store holds only the anchor key, so it never duplicates server state.
- Virtualization was considered and deferred: at a 60-item page size, reaching 1,000 tiles takes 17 scroll pages, and `loading="lazy"` already keeps image decode bounded. If profiling shows DOM cost dominating, virtualization can be added inside `MediaGrid` without touching the store or the item component.

**Alternatives considered**:
- *Selection in React state at the dialog level* — rejected: every toggle re-renders the whole subtree.
- *Adding a virtualization library up front* — rejected: a new dependency outside the approved stack table, solving a problem not yet measured.

---

## R8. Toast surface for mutation errors

**Decision**: A ~40-line in-house toast: `shared/store/useToastStore.ts` (Zustand queue with auto-dismiss) plus `shared/components/ui/toaster.tsx` rendered once at the app root. `shared/lib/queryClient.ts` gains a global `mutations.onError` that pushes an error toast.

**Rationale**: Constitution IV requires a mutation-error toast, and the codebase has none — `AiGeneratePage.tsx` fakes one with local state. Shadcn's toast ships as the external `sonner` package, which is not in the approved stack table, so adding it would require a constitution amendment for a trivial component. Building it from existing Tailwind primitives keeps the dependency list unchanged and satisfies the principle.

**Alternatives considered**:
- *Add `sonner`* — rejected: constitution amendment for ~40 lines.
- *Per-mutation inline error text only* — rejected: fails the explicit `mutations.onError` requirement, and a bulk delete's outcome must be visible after the dialog body has already re-rendered.

---

## R9. Rate limits for the new endpoints

**Decision**: Per-route overrides on top of the global 100/min/IP, keyed by user id rather than IP:

| Endpoint | Limit | Reasoning |
|---|---|---|
| `GET …/children` | 240 / min | Infinite scroll legitimately fires many requests; must not throttle normal browsing |
| `POST /media/bulk-delete` | 20 / min | Irreversible; 20 batches ≈ 10,000 items per minute, far above human use |
| `PATCH /media/bulk-update` | 40 / min | Reversible, so looser, but still bounded |

**Rationale**: FR-033 requires rate limiting; the global IP limit alone would either throttle a single administrator's scrolling or leave mass deletion effectively unbounded. `@fastify/rate-limit` supports per-route `config.rateLimit` with a custom `keyGenerator`, already registered globally in `app.ts:38` with Redis backing.

**Alternatives considered**:
- *Global limit only* — rejected: 100/min/IP is simultaneously too tight for scroll and too loose for deletion.
- *IP-keyed per-route limits* — rejected: two administrators behind one office NAT would throttle each other.

---

## R10. Observability wiring

**Decision**: Three signals, all on existing infrastructure —
1. **Structured log** per bulk operation via the existing Pino `logger`, with `module: 'media'`, actor, scope, mode, `attempted`/`affected` counts, outcome.
2. **Durable audit row** via `createAuditLog`, extended with an optional `metadata` JSON payload holding counts and affected refs. Requires a nullable `metadata` column on `audit_logs`.
3. **Counted signal** for worker health: `pending_file_deletions` grouped by status, exposed on an admin-only health sub-route, plus a Redis counter incremented on each retry exhaustion.

**Rationale**: Clarification Q5 (option B). The repo has no metrics stack (no `prom-client`), so a countable signal must come from something already present — a table `COUNT` and a Redis counter both qualify and need no new infrastructure. FR-039 forbids credentials or full payloads in these records, so only refs and counts are stored.

**Alternatives considered**:
- *One audit row per affected item* — rejected: 500 inserts per operation, and the grouping (which operation deleted these?) is lost.
- *Introduce Prometheus/OpenTelemetry* — rejected: new infrastructure, out of scope, and A-015 explicitly keeps worker state out of the dashboard.

---

## R11. i18n namespace registration

**Decision**: Add `media.json` for `en` and `ar`, imported statically in `shared/i18n/index.ts` alongside the existing `common` resources; components call `useTranslation('media')`. Arabic uses ICU-free i18next plural keys (`_zero`, `_one`, `_two`, `_few`, `_many`, `_other`) for the selection counter.

**Rationale**: The current init (`shared/i18n/index.ts:16`) registers exactly one namespace via static imports. Matching that pattern keeps the bundle deterministic and avoids a loading state for translations inside a modal. Arabic genuinely uses six plural categories — the counter "N of M selected" is the one string in this feature where that matters (FR-034, SC-005).

**Alternatives considered**:
- *`i18next-http-backend` (named in the constitution)* — deferred: it is not installed and the repo uses static imports everywhere. Switching loading strategy is a global change, not a feature-local one; noted for a future alignment PR.
- *Reuse the `common` namespace* — rejected: the spec requires a dedicated `media` namespace (A-012), and `common.json` is already large.

---

## Resolved unknowns summary

| Unknown | Resolution |
|---|---|
| How to page a union of two tables without loading everything | R1 — keyset cursor `(ts, source, id)`, `limit+1` per table, merge in service |
| How a bulk request names an item | R2 — explicit `{source, id}` pair everywhere |
| How to make file deletion durable without a job runner | R3 — transactional outbox table + BullMQ worker with bounded retries |
| How to find the R2 key for a row that only stores a URL | R4 — derive at delete time from `R2_PUBLIC_URL`, persist on the outbox row |
| How "select all N" avoids sending N ids | R5 — `mode: 'level'` scope filter with capped exclusions |
| What happens when a move collides | R6 — pre-read the unique key, skip and report, batch continues |
| How to hit 100 ms toggles at 1,000 tiles | R7 — per-item store selector + `React.memo` + `Set` |
| Where mutation-error toasts come from | R8 — in-house toast store + global `mutations.onError` |
| What rate limits the new endpoints carry | R9 — user-keyed per-route overrides (240 / 20 / 40 per minute) |
| What observability is required and where it lands | R10 — Pino log, audit row with `metadata`, outbox counts + Redis counter |
| How the `media` namespace loads | R11 — static import beside `common`, Arabic plural keys |
