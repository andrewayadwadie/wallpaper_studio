# Implementation Plan: Category Media Manager Modal

**Branch**: `020-category-media-manager` | **Date**: 2026-07-27 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/020-category-media-manager/spec.md`

## Summary

Clicking a category in Apps & Categories opens a large modal that browses that category's media as a cursor-paginated grid, supports multi-select (per item, loaded-page select-all, shift-range, and whole-level select), and runs bulk delete / bulk edit as single operations with partial-result reporting. Classification categories render their sub-categories as cards plus a virtual "Unassigned" bucket, drillable in-place via a depth-agnostic path stack with breadcrumb and back.

Technical approach: a new backend `media` module (routes → controller → service → repository) exposing one cursor-paged children endpoint and two bulk endpoints; media identity is the explicit pair `(source, id)` because a category's media is the union of `uploaded_images` and `image_assignments`. Bulk delete is a Prisma transaction that removes rows **and** writes file-deletion outbox rows in the same commit, after which a BullMQ worker reclaims R2 objects with bounded retries — durability comes from the outbox table, not from the queue. Frontend adds `features/media/` with a Zustand selection store (`Set<string>` keyed by `source:id`, plus a whole-level mode with exclusions), per-item selector subscriptions and `React.memo` to keep 1,000+ tiles responsive, TanStack Query `useInfiniteQuery` for paging, and a new `media` i18n namespace in `ar` + `en`.

## Technical Context

**Language/Version**: TypeScript 5.5, Node.js 20 LTS
**Primary Dependencies**: Backend — Fastify 4, Prisma 5, Zod 3, ioredis 5, Pino 9, `@aws-sdk/client-s3` (R2), **BullMQ (new)**. Frontend — React 18, Vite 5, TanStack Query v5, TanStack Router v1, Zustand 4, React Hook Form + Zod resolver, Radix/Shadcn primitives, react-i18next, Axios
**Storage**: PostgreSQL 15 via Prisma; Redis 7 for cache/rate-limit and now the BullMQ queue; Cloudflare R2 for image objects (local disk when `STORAGE_PROVIDER=local`)
**Testing**: Vitest on both sides (backend uses Vitest, not Jest — see Complexity Tracking), React Testing Library for components
**Target Platform**: Linux container serving API + built SPA from one port; dashboard runs in modern desktop and tablet browsers
**Project Type**: Web application — `backend/` (Fastify API) + `frontend/` (React SPA), single repo
**Performance Goals**: First page of a grid visible < 2 s (SC-001); single-item selection toggle < 100 ms at 1,000+ loaded tiles (SC-003); 500-item delete returns < 5 s (SC-010); whole-level operation = exactly one round trip regardless of level size (SC-008)
**Constraints**: Never load a whole category into memory — the existing `getCategoryImages` loads every row then slices, which this feature must not repeat (FR-005); ≤ 500 items per listed bulk request; record deletion atomic per batch; pending file deletions survive process restart (FR-026a); zero hardcoded UI strings, verified RTL + LTR (FR-034/FR-035); no `any`
**Scale/Scope**: Categories of 10,000+ media items; ~6 new backend files + 1 worker + 2 migrations; ~14 new frontend files; 2 new locale files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Status | How this plan satisfies it |
|---|---|---|---|
| I. Clean Layered Architecture | New backend work lives in a self-contained module with routes → controller → service → repository, no cross-layer imports | **PASS** | New `backend/src/modules/media/` with all six files. Repository is the only Prisma caller. The worker calls the same repository, never Prisma directly. Frontend work is `frontend/src/features/media/` with `api/ hooks/ store/ components/` |
| II. Type-Safety Across the Stack | No `any`; Zod validates every boundary; types via `z.infer<>` | **PASS** | Zod schemas in `media.schema.ts` (backend) mirrored in `media.schemas.ts` (frontend); every API response `.parse()`d client-side; `MediaRef`, `BulkResult`, cursor types all inferred. Prisma remains authoritative for entity fields |
| III. Security by Default | RBAC, rate limiting, input validation on every new endpoint | **PASS** | All three endpoints behind `[verifyToken, verifyAdmin]`; per-route `config.rateLimit` tighter than the global 100/min; every body/query/param Zod-validated before the service runs; ownership (app → category → classification) verified server-side on every request, never trusted from the client |
| IV. Observability & Error Handling | Centralized error handler, `AppError`, structured logs, frontend toast on mutation error | **PASS** | Services throw `AppError`; existing `errorHandler` untouched. FR-036–FR-039 add per-operation structured logs, a durable audit row, and counted worker-failure signals. Frontend gets a global mutation `onError` toast (currently missing) plus per-mutation rollback |
| V. Localization-First | All strings externalized, RTL verified, no hardcoded JSX text | **PASS** | New `media` namespace registered in `shared/i18n/index.ts` for `en` + `ar`, Arabic plural forms for the selection counter, layout built with logical properties (`ms-`/`me-`/`start-`/`end-`) so RTL mirrors without overrides |

**Tech stack additions**: BullMQ is explicitly named in the constitution's approved stack table (*"Redis 7+ — Sessions, rate-limit, BullMQ queues"*), so adding it requires no amendment. No other new runtime dependency is introduced — the toast is built in-house from existing primitives rather than pulling a new library.

**Post-Phase-1 re-check**: PASS. The design added an outbox table and an audit `metadata` column; neither crosses a layer boundary, weakens a security control, or introduces an unapproved technology.

## Project Structure

### Documentation (this feature)

```text
specs/020-category-media-manager/
├── plan.md              # This file
├── spec.md              # Feature specification (clarified)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── media-api.md     # Phase 1 output — endpoint contracts
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
backend/
├── prisma/
│   ├── schema.prisma                      # MODIFY: PendingFileDeletion model, AuditLog.metadata, 3 composite indexes
│   └── migrations/
│       └── <ts>_media_manager/            # NEW: migration for the above
├── src/
│   ├── modules/
│   │   └── media/                         # NEW MODULE
│   │       ├── media.routes.ts            # 3 routes, guards + per-route rate limits
│   │       ├── media.controller.ts        # parse → delegate → envelope
│   │       ├── media.service.ts           # ownership, collision, batching, audit, outbox handoff
│   │       ├── media.repository.ts        # sole Prisma caller: cursor page, bulk delete tx, bulk update
│   │       ├── media.schema.ts            # Zod: MediaRef, Selection, cursor, bulk bodies, responses
│   │       └── __tests__/media.test.ts    # Vitest: endpoints + service rules
│   ├── queues/                            # NEW
│   │   ├── fileDeletion.queue.ts          # BullMQ queue + enqueue helper
│   │   └── fileDeletion.worker.ts         # consumer: R2/local delete, bounded retry, failure counter
│   ├── shared/
│   │   ├── services/
│   │   │   ├── audit.service.ts           # MODIFY: accept optional metadata
│   │   │   └── storage.service.ts         # NEW: deleteObjects() + URL→key derivation
│   │   └── lib/prisma.ts                  # reuse existing singleton (module must not construct its own client)
│   └── server.ts                          # MODIFY: register mediaRoutes, start worker, drain on shutdown
│
frontend/
└── src/
    ├── features/media/                    # NEW FEATURE
    │   ├── api/
    │   │   ├── media.schemas.ts           # Zod mirrors of the API contract
    │   │   └── media.api.ts               # axios calls, each response .parse()d
    │   ├── hooks/
    │   │   ├── useCategoryChildren.ts     # useInfiniteQuery over the children endpoint
    │   │   ├── useBulkDeleteMedia.ts      # optimistic remove + rollback + invalidate + toast
    │   │   └── useBulkUpdateMedia.ts      # same shape for edits
    │   ├── store/
    │   │   └── useMediaSelectionStore.ts  # Zustand: mode, Set<string>, exclusions, path stack, anchor
    │   └── components/
    │       ├── CategoryMediaDialog.tsx    # shell: breadcrumb, back, level routing, footer
    │       ├── MediaGrid.tsx              # grid + infinite scroll sentinel + states
    │       ├── MediaGridItem.tsx          # React.memo tile: image, checkbox, hover overlay
    │       ├── SubCategoryGrid.tsx        # sub-category cards + virtual "Unassigned"
    │       ├── SelectionToolbar.tsx       # tri-state master control, counter, select-all-at-level
    │       ├── BulkActionsBar.tsx         # delete / edit / clear, animated
    │       ├── BulkEditSheet.tsx          # RHF + zodResolver, 3 fields
    │       └── MediaPreviewDialog.tsx     # large single-image preview
    ├── features/apps-management/components/CategoryCard.tsx   # MODIFY: click opens the new dialog
    └── shared/
        ├── components/ui/toaster.tsx      # NEW: in-house toast surface
        ├── store/useToastStore.ts         # NEW: tiny Zustand toast queue
        ├── lib/queryClient.ts             # MODIFY: global mutation onError → toast
        └── i18n/
            ├── index.ts                   # MODIFY: register `media` namespace
            └── locales/{en,ar}/media.json # NEW
```

**Structure Decision**: Web application layout, matching the existing monorepo. Backend gains a new self-contained module `backend/src/modules/media/` (siblings: `apps/`, `content/`, `ai/`) rather than extending `apps/`, because bulk operations span both media stores and are not scoped to a single app resource path. The queue and its worker live in a new `backend/src/queues/` directory since they are cross-module infrastructure, and they reach the database only through `media.repository.ts`. Frontend gains `frontend/src/features/media/` in the mandated `api/ hooks/ store/ components/` shape; the only edit outside it is the `CategoryCard` click target plus the shared toast/i18n wiring.

## Complexity Tracking

> Deviations that need justification.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| New `pending_file_deletions` table (outbox) rather than enqueueing straight to BullMQ | FR-026a requires that a crash or restart never loses a pending file deletion. A queue write that happens *after* the DB commit has a window where the rows are gone and the job was never enqueued | Enqueue-after-commit leaves orphaned R2 objects with no record they ever existed. Enqueue-before-commit can delete files for a transaction that then rolls back — strictly worse, and irreversible |
| New `metadata Json?` column on `audit_logs` | FR-037 requires a durable record carrying counts and affected item references; the existing audit row holds a single `resourceId` and cannot express "412 items, these refs" | Writing one audit row per deleted item would mean 500 inserts per operation and would still lose the grouping. Logging only (no audit row) fails FR-037 because logs rotate |
| Backend tests use Vitest, while the constitution's stack table names Jest + Supertest | Pre-existing repo reality: `backend/package.json` runs `vitest`, and `modules/apps/__tests__/apps.test.ts` is a Vitest suite. Introducing Jest alongside it would mean two runners and two configs | Rewriting the existing backend suite onto Jest is out of scope for this feature. Flagged so a future constitution PATCH can align the table with the codebase |
| In-house toast (`useToastStore` + `toaster.tsx`) instead of a toast library | Constitution IV mandates a mutation-error toast, and none exists today. Shadcn's toast ships as the external `sonner` package, which is not in the approved stack table | Adding `sonner` would need a constitution amendment for a ~40-line component. Reusing the existing Tailwind + Radix primitives keeps the dependency list unchanged |
| Three new composite indexes on existing tables | Cursor pagination merge-sorts two tables by timestamp with a stable tiebreak; without `(category_id, created_at DESC, id)` and the classification-scoped variant, every page scan degrades on large categories and SC-004 fails | Relying on the existing single-column indexes forces a sort of the whole category per page — the exact behaviour FR-005 exists to eliminate |
