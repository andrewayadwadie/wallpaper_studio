# Quickstart: Category Media Manager Modal

**Feature**: 020-category-media-manager
**Branch**: `020-category-media-manager`

How to get this feature running locally, verify it, and know where each piece lives.

---

## 1. Prerequisites

The usual stack, per the project memory (this machine has local PostgreSQL on 5432 **and** 5433, so Docker Postgres uses **5434**):

```bash
docker start wallpaper-postgres wallpaper-redis
# or, first time:
# docker run -d --name wallpaper-redis -p 6379:6379 redis:7
# docker run -d --name wallpaper-postgres -e POSTGRES_PASSWORD=password \
#   -e POSTGRES_DB=wallpaper_studio -p 5434:5432 \
#   -v wallpaper_postgres_data:/var/lib/postgresql/data postgres:15
```

Redis is no longer optional for this feature — it backs the BullMQ file-deletion queue as well as rate limiting.

---

## 2. Install and migrate

```bash
cd backend
npm install                    # picks up the new bullmq dependency
npx prisma migrate dev         # applies <ts>_media_manager
npx prisma generate
```

> If `prisma generate` fails with `EPERM`, the dev server is holding the query-engine DLL. Stop it, generate, restart.

The migration adds `pending_file_deletions`, `audit_logs.metadata`, and three composite indexes. Nothing is dropped or backfilled.

---

## 3. Run

```bash
cd backend  && npm run dev     # :3001 — API + file-deletion worker in-process
cd frontend && npm run dev     # :5173
```

Log in with `admin@example.com` / `Admin1234!`, then go to **Apps & Categories**.

---

## 4. Verify the feature

| # | Action | Expected |
|---|---|---|
| 1 | Click any `IMAGES` category | Large modal opens; wallpaper-shaped grid; header shows name + total |
| 2 | Scroll to the bottom | Next page appends; scroll position holds; no full reload |
| 3 | Click a tile with nothing selected | Large preview opens |
| 4 | Tick one tile, then click another tile's body | Second tile toggles selection instead of previewing |
| 5 | Shift-click a tile further down | Whole range between the two is selected |
| 6 | Use the master control | Tri-state: none → all loaded → none; counter tracks it |
| 7 | With a partial selection, use "select all N at this level" | Counter jumps to the level total; deselecting one drops it by exactly one |
| 8 | Bulk delete a selection | Confirmation names the exact count; grid updates immediately; success toast; category count refreshes |
| 9 | Bulk edit → move to another category | Items leave the source grid and appear in the destination |
| 10 | Open an `IMAGE_CLASSIFICATION` category | Sub-category cards with covers and counts; `Unassigned` card only if it has items |
| 11 | Click a sub-category | Same modal shows its grid; breadcrumb reads app → category → sub-category |
| 12 | Click the category in the breadcrumb | Back one level; any selection is cleared |
| 13 | Switch language to Arabic | All text Arabic; layout mirrors; counter uses the right plural form |

---

## 5. Verify durable file cleanup

The point of the outbox is that a crash cannot lose a pending deletion.

```bash
# after a bulk delete of uploaded images:
docker exec -i wallpaper-postgres psql -U postgres wallpaper_studio \
  -c "SELECT status, count(*) FROM pending_file_deletions GROUP BY status;"
```

Expect rows to move `PENDING → DONE` within seconds. To prove durability, stop the backend mid-delete and restart it: `PENDING` rows are still there and get picked up by the sweep.

The same numbers are available over HTTP (admin token required):

```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:3001/api/v1/health/queues
```

A non-zero, non-decreasing `failed` count means R2 deletes are failing — check `R2_*` env vars.

---

## 6. Tests

```bash
cd backend  && npm test        # Vitest — endpoints, service rules, outbox writes
cd frontend && npm test        # Vitest + RTL — selection store, hooks, memoization
```

Both must pass with zero ESLint warnings and a clean `tsc --noEmit` before the PR (constitution, Development Workflow).

---

## 7. Where things live

**Backend**

| Path | Role |
|---|---|
| `src/modules/media/media.routes.ts` | 3 routes, guards, per-route rate limits |
| `src/modules/media/media.controller.ts` | Parse → delegate → envelope. No business logic |
| `src/modules/media/media.service.ts` | Ownership checks, batching, collisions, audit, outbox handoff |
| `src/modules/media/media.repository.ts` | The only Prisma caller in this feature |
| `src/modules/media/media.schema.ts` | Zod source of truth for every I/O shape |
| `src/queues/fileDeletion.queue.ts` | BullMQ queue + enqueue helper |
| `src/queues/fileDeletion.worker.ts` | Consumer: delete objects, bounded retry, failure counter |
| `src/shared/services/storage.service.ts` | `deriveStorageKey()` + `deleteObjects()` |

**Frontend** — everything under `src/features/media/` (`api/`, `hooks/`, `store/`, `components/`), plus three edits outside it: the `CategoryCard` click target, the `media` namespace registration in `shared/i18n/index.ts`, and the global mutation `onError` toast in `shared/lib/queryClient.ts`.

---

## 8. Gotchas

- **Do not reuse `categoriesService.getCategoryImages`.** It loads every row of both tables into memory and slices — the exact behaviour FR-005 exists to prevent. The new repository does keyset pagination instead.
- **Media identity is `(source, id)`, never a bare id.** A bare uuid cannot say which table it came from, and only uploads own a stored file.
- **Use the Prisma singleton** at `shared/lib/prisma.ts`. Several existing services construct their own `new PrismaClient()`; do not copy that.
- **The outbox row must be written inside the delete transaction.** Writing it after the commit reintroduces the crash window the design exists to close.
- **`lucide-react` has no `ImageSearch`** — use `Search`.
- **Arabic plurals need six keys** (`_zero`, `_one`, `_two`, `_few`, `_many`, `_other`) for the selection counter. Two keys will read wrong for counts like 3 and 11.
- **Bash `!` in `Admin1234!`** gets mangled by `curl`/`printf`; use a heredoc or Node's http module when scripting login.
