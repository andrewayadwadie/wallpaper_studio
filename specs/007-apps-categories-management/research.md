# Research: Apps and Categories Management (SPEC 007)

## Decision 1 — Cloudinary deletion for Unsplash image assignments

**Decision**: No Cloudinary API call is needed when deleting an `ImageAssignment`.

**Rationale**: Images assigned through the Unsplash Topic Browser (SPEC 006) are referenced by their Unsplash-hosted URLs (`imageUrl`, `thumbUrl` on `ImageAssignment`). They are never uploaded to Cloudinary — only AI-generated images (`GeneratedImage`) are stored there. Deleting an `ImageAssignment` means removing the database record only. The `Assumptions` section of the spec mentions "Cloudinary" as an example; it does not apply to this entity. This simplifies the delete service to a single Prisma call with no external API dependency.

**Alternatives considered**: Uploading Unsplash images to Cloudinary on assignment for storage independence — rejected because SPEC 006 explicitly uses Unsplash CDN URLs and the Unsplash ToS permits direct linking. Adding a Cloudinary upload step was out of scope for SPEC 006 and remains so here.

---

## Decision 2 — Audit log storage: DB table vs structured log entries

**Decision**: Dedicated `AuditLog` database table.

**Rationale**: Structured log entries written to Pino/stdout are ephemeral and not queryable. For a dashboard where admins may need to review who deleted what and when, a queryable audit trail in the database is significantly more useful. The table is append-only (no updates/deletes), lightweight (UUID, actor, action, resourceId, resourceType, timestamp), and can be exposed as a read-only endpoint in a future spec without any migration work.

**Alternatives considered**: Writing audit events only to Pino structured logs — rejected because logs are not queryable by the application and may be rotated. A hybrid approach (DB + log) adds complexity with no clear benefit.

---

## Decision 3 — Role guard middleware: inline check vs dedicated middleware

**Decision**: New `verifyAdmin` middleware (`backend/src/shared/middleware/verifyAdmin.ts`) that asserts `request.user.role === 'ADMIN'` after `verifyToken` runs.

**Rationale**: The existing `verifyToken` validates the JWT but does not check role. Adding an inline `if (request.user.role !== 'ADMIN')` in every controller violates DRY and constitution Principle I (business logic in controllers is forbidden). A thin Fastify `preHandler` middleware composed as `[verifyToken, verifyAdmin]` keeps controllers clean and role enforcement consistent. Since the current schema only has one role (`ADMIN`), this guard is belt-and-suspenders today but becomes critical if non-admin roles are added later.

**Alternatives considered**: Checking role inside each service — rejected because services should not know about HTTP contexts. Adding role check inside `verifyToken` — rejected because token validation and authorization are separate concerns.

---

## Decision 4 — Categories API nesting: separate plugin vs sub-routes inside apps plugin

**Decision**: Register all app, category, and nested-image-list routes as sub-routes inside the existing `appsRoutes` Fastify plugin, while keeping controller logic in separate files (`apps.controller.ts`, `categories.controller.ts`).

**Rationale**: All category and image-list routes are prefixed under `/api/v1/apps`, so registering them all in `apps.routes.ts` avoids having to re-declare the `:appId` path parameter in a separate plugin. Fastify's parameter scoping means `:appId` on the parent path is accessible in child handlers automatically. Controllers remain in separate files per the constitution's module structure requirement.

**Alternatives considered**: A separate `categories` module registered at `/api/v1/apps/:appId/categories` — technically works in Fastify but requires duplicating the prefix in server.ts and navigating parameter scoping carefully. Not simpler than the chosen approach.

---

## Decision 5 — Schema additions required

**Summary of Prisma schema changes needed (new migration):**

| Change | Reason |
|---|---|
| Add `Platform` enum (`ANDROID`, `IOS`, `BOTH`) | FR-001 requires platform type on App |
| Add `platform Platform @default(BOTH)` to `App` | Support the enum field |
| Add `@@unique([name])` to `App` | FR-001 enforces unique app names globally |
| Add `displayOrder Int @default(0)` to `Category` | FR-005 requires numeric ordering |
| Add `@@unique([name, appId])` to `Category` | Enforce per-app category name uniqueness (clarification Q3) |
| Add `AuditLog` model | FR-019 requires persistent audit trail |

**AuditLog model design:**
```
AuditLog {
  id           UUID PK
  actorId      UUID (references user, stored as plain field — no FK to avoid cascade complexity)
  action       VARCHAR(100)  e.g. "DELETE_APP", "DELETE_CATEGORY", "DELETE_IMAGE"
  resourceType VARCHAR(50)   e.g. "app", "category", "image"
  resourceId   UUID
  createdAt    DateTime @default(now())
}
Indexes: actorId, createdAt(desc)
```

No foreign key from `AuditLog.actorId` to `User.id` — audit records must survive user deletion.

---

## Decision 6 — Image assignment "move category" implementation

**Decision**: `PATCH /api/v1/content/images/:imageId` accepts `{ categoryId?, isTopRated? }` and updates the `ImageAssignment` record. Moving to a new category requires verifying: (a) the target category exists, (b) the target category belongs to the same app as the source category. The `@@unique([unsplashId, categoryId])` constraint must be respected — moving an image that already exists in the target category returns 409.

**Rationale**: The unique constraint on `(unsplashId, categoryId)` is per-category, so moving an image between categories is safe as long as the image isn't already in the target. The same-app constraint (FR-012, "within the same app") must be checked in the service layer: look up both `source.category.appId` and `target.category.appId` and compare them.

---

## Decision 7 — Frontend optimistic update patterns per mutation type

| Mutation | Optimistic approach |
|---|---|
| Create app | Prepend temp record to `apps` query cache with generated temp ID; replace on success |
| Update app | Patch matching record in cache immediately; revert on error |
| Delete app | Remove from cache immediately; restore on error |
| Create category | Append to `categories[appId]` cache; replace on success |
| Update category | Patch in `categories[appId]` cache; revert on error |
| Delete category | Remove from cache; restore on error |
| Toggle Top Rated / Move | Patch `images[categoryId]` cache; revert on error |
| Delete image | Remove from `images[categoryId]` cache; restore on error |

All mutations use TanStack Query v5 `useMutation` with `onMutate` (optimistic), `onError` (rollback via `context`), and `onSettled` (invalidate to sync with server).
