# Implementation Plan: Apps and Categories Management

**Branch**: `007-apps-categories-management` | **Date**: 2026-03-09 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/007-apps-categories-management/spec.md`

## Summary

Implement a full-stack Apps and Categories management page in the existing dashboard. Extends the existing `apps`, `content`, and Prisma schema with full CRUD for apps and categories, paginated image management, optimistic UI, audit logging, and admin-role enforcement. Frontend adds a new `/dashboard/manage` page replacing the placeholder, with a two-panel layout (app list left, category/image detail right), modals for creation/editing, and delete confirmation dialogs. All UI text is fully localized in English and Arabic.

## Technical Context

**Language/Version**: TypeScript 5.4+ (both backend and frontend)
**Primary Dependencies**: Fastify 4, Prisma 5, Zod, React 18, TanStack Query v5, TanStack Router v1, React Hook Form + Zod, Shadcn/ui + Tailwind CSS 3, react-i18next
**Storage**: PostgreSQL 15 (via Prisma) — new migration adds `Platform` enum, `displayOrder`, `@@unique` constraints, and `AuditLog` table
**Testing**: TypeScript `tsc --noEmit` (both backend and frontend)
**Target Platform**: Node.js 20 LTS (backend), Vite 5 (frontend)
**Project Type**: Web application — Fastify REST API + React SPA
**Performance Goals**: Optimistic updates < 100ms; skeleton visible < 200ms; rollback < 500ms on error
**Constraints**: `exactOptionalPropertyTypes: true` in both tsconfigs; Prisma EPERM on Windows — stop node before `prisma generate`
**Scale/Scope**: Single-tenant admin dashboard; expected < 100 apps, < 1000 categories total

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Clean Layered Architecture | ✅ PASS | Routes → Controllers → Services → Prisma. New `verifyAdmin` middleware. Categories logic in `categories.controller.ts` + `categories.service.ts` inside `apps/` module folder. No cross-layer imports. |
| II. Type-Safety | ✅ PASS | All new Zod schemas as source of truth. No `any` types. `z.infer<>` for all request/response types. |
| III. Security by Default | ✅ PASS | All endpoints gated by `[verifyToken, verifyAdmin]`. Admin role checked explicitly in dedicated middleware. |
| IV. Observability & Error Handling | ✅ PASS | `AppError` for all domain errors. Audit log for all destructive actions (FR-019). Pino structured logging in services. |
| V. Localization-First | ✅ PASS | All new UI strings in `en/common.json` and `ar/common.json` under `manage` namespace. CSS logical properties for RTL. |

No constitution violations. Complexity Tracking table not required.

## Project Structure

### Documentation (this feature)

```text
specs/007-apps-categories-management/
├── plan.md              ← this file
├── research.md          ← Phase 0 complete
├── data-model.md        ← Phase 1 complete
├── quickstart.md        ← Phase 1 complete
├── contracts/
│   └── api.md           ← Phase 1 complete
└── tasks.md             ← Phase 2 output (/speckit.tasks)
```

### Source Code

```text
backend/
├── prisma/
│   ├── schema.prisma                         MODIFY — add Platform enum, platform field,
│   │                                                   displayOrder, @@unique constraints, AuditLog
│   └── migrations/<timestamp>_add_platform_displayorder_auditlog/
│       └── migration.sql                     NEW
├── src/
│   ├── modules/
│   │   ├── apps/
│   │   │   ├── apps.schema.ts                NEW  — CreateAppSchema, UpdateAppSchema (Zod)
│   │   │   ├── apps.service.ts               MODIFY — full CRUD (listApps, getApp, createApp,
│   │   │   │                                          updateApp, deleteApp)
│   │   │   ├── apps.controller.ts            MODIFY — handlers for all 5 app routes
│   │   │   ├── apps.routes.ts                MODIFY — 5 app routes + categories sub-routes
│   │   │   │                                          + image-list sub-route
│   │   │   ├── categories.schema.ts          NEW  — CreateCategorySchema, UpdateCategorySchema
│   │   │   ├── categories.service.ts         NEW  — listCategories, createCategory,
│   │   │   │                                          updateCategory, deleteCategory
│   │   │   └── categories.controller.ts      NEW  — handlers for all 4 category routes
│   │   │                                             + getImages handler
│   │   └── content/
│   │       ├── content.schema.ts             MODIFY — add UpdateImageSchema
│   │       ├── content.service.ts            MODIFY — add updateImage, deleteImage
│   │       ├── content.controller.ts         MODIFY — add updateImage, deleteImage handlers
│   │       └── content.routes.ts             MODIFY — add PATCH /:imageId, DELETE /:imageId
│   └── shared/
│       ├── middleware/
│       │   └── verifyAdmin.ts                NEW  — role guard (ADMIN only)
│       └── services/
│           └── audit.service.ts              NEW  — createAuditLog(actorId, action,
│                                                       resourceType, resourceId)
└── postman/
    └── wallpaper-studio.json                 MODIFY — extend Apps folder + add new requests

frontend/
├── src/
│   ├── features/
│   │   └── apps-management/
│   │       ├── api/
│   │       │   └── appsManagementApi.ts      NEW  — all API calls (apps + categories + images)
│   │       ├── hooks/
│   │       │   ├── useApps.ts                NEW  — TanStack Query, staleTime 30s
│   │       │   ├── useApp.ts                 NEW  — single app with categories
│   │       │   ├── useCreateApp.ts           NEW  — mutation + optimistic prepend
│   │       │   ├── useUpdateApp.ts           NEW  — mutation + optimistic patch
│   │       │   ├── useDeleteApp.ts           NEW  — mutation + optimistic remove
│   │       │   ├── useCategories.ts          NEW  — categories for selected app
│   │       │   ├── useCreateCategory.ts      NEW  — mutation + optimistic append
│   │       │   ├── useUpdateCategory.ts      NEW  — mutation + optimistic patch
│   │       │   ├── useDeleteCategory.ts      NEW  — mutation + optimistic remove
│   │       │   ├── useCategoryImages.ts      NEW  — paginated images for a category
│   │       │   ├── useUpdateImage.ts         NEW  — mutation + optimistic patch
│   │       │   └── useDeleteImage.ts         NEW  — mutation + optimistic remove
│   │       └── components/
│   │           ├── AppCard.tsx               NEW  — card with name, platform badge,
│   │           │                                     category count, edit/delete buttons
│   │           ├── AppList.tsx               NEW  — left panel with skeleton + empty state
│   │           ├── AppFormModal.tsx          NEW  — create/edit modal (RHF + Zod)
│   │           ├── CategoryCard.tsx          NEW  — expandable card with image count,
│   │           │                                     edit/delete, expand toggle
│   │           ├── CategoryList.tsx          NEW  — right panel skeleton + empty state
│   │           ├── CategoryFormModal.tsx     NEW  — create/edit modal (RHF + Zod)
│   │           ├── ImageGrid.tsx             NEW  — paginated grid within expanded category
│   │           ├── ImageCard.tsx             NEW  — thumbnail + Top Rated badge + edit/delete
│   │           ├── ImageEditModal.tsx        NEW  — toggle isTopRated + category selector
│   │           └── DeleteConfirmDialog.tsx   NEW  — reusable confirm dialog (app/category/image)
│   ├── pages/
│   │   └── AppsManagementPage.tsx            NEW  — page root, two-panel layout, app selection state
│   ├── router/
│   │   └── index.tsx                         MODIFY — replace PlaceholderPage with AppsManagementPage
│   └── shared/
│       └── i18n/
│           └── locales/
│               ├── en/common.json            MODIFY — add `manage` namespace keys
│               └── ar/common.json            MODIFY — add Arabic translations
```

**Structure Decision**: Web application (Option 2 from template). Backend follows `src/modules/<name>/` self-contained module pattern. Categories files live inside `apps/` module folder (not a separate module) because they are always addressed through a parent `appId`. Frontend follows `src/features/<name>/` with `api/`, `hooks/`, `components/` sub-folders per constitution Principle I.

## Complexity Tracking

No constitution violations detected. Table omitted.

---

## Phase 0: Research

**Status**: Complete — see [research.md](research.md)

Key decisions made:
- No Cloudinary deletion for image assignments (Unsplash-hosted URLs only)
- AuditLog stored in DB table (not just log entries)
- `verifyAdmin` as a separate middleware composed with `verifyToken`
- All category + image-list routes inside `apps.routes.ts` plugin
- Optimistic updates use TanStack Query v5 `onMutate` / `onError` / `onSettled` pattern

## Phase 1: Design & Contracts

**Status**: Complete

Artifacts produced:
- [data-model.md](data-model.md) — schema changes, entity fields, migration summary
- [contracts/api.md](contracts/api.md) — all 12 endpoints with request/response shapes and error codes
- [quickstart.md](quickstart.md) — setup steps + 14 test scenarios

## Implementation Notes

### Backend: key patterns to follow

**verifyAdmin middleware** (`verifyToken` must run first):
```typescript
export async function verifyAdmin(request: FastifyRequest, reply: FastifyReply) {
  if (request.user.role !== 'ADMIN') throw AppError.forbidden()
}
// Usage in routes: preHandler: [verifyToken, verifyAdmin]
```

**Audit service** (fire-and-forget, non-blocking):
```typescript
// audit.service.ts
export async function createAuditLog(actorId, action, resourceType, resourceId) {
  await prisma.auditLog.create({ data: { actorId, action, resourceType, resourceId } })
}
// In delete service: await createAuditLog(...) then delete
```

**Category cross-app move check**:
```typescript
const source = await prisma.imageAssignment.findUnique({ where: { id: imageId }, include: { category: true } })
const target = await prisma.category.findUnique({ where: { id: data.categoryId } })
if (source.category.appId !== target.appId) throw new AppError('Cross-app moves are not permitted', 409, 'CROSS_APP_MOVE')
```

**exactOptionalPropertyTypes** — use spread for optional fields:
```typescript
...(data.description !== undefined ? { description: data.description } : {})
```

### Frontend: key patterns to follow

**Optimistic update template** (TanStack Query v5):
```typescript
const mutation = useMutation({
  mutationFn: (vars) => api.deleteApp(vars.id),
  onMutate: async (vars) => {
    await queryClient.cancelQueries({ queryKey: ['apps'] })
    const previous = queryClient.getQueryData(['apps'])
    queryClient.setQueryData(['apps'], (old) => old.filter(a => a.id !== vars.id))
    return { previous }
  },
  onError: (_err, _vars, context) => {
    queryClient.setQueryData(['apps'], context.previous)
  },
  onSettled: () => queryClient.invalidateQueries({ queryKey: ['apps'] }),
})
```

**RTL-safe classes**: Use `ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-` everywhere instead of `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-`.

**i18n namespace**: all new keys under `manage.*` in `common.json`.

**Shadcn/ui components to use**: `Dialog`, `AlertDialog` (for confirmations), `Select`, `Checkbox`, `Badge`, `Skeleton`, `Button`, `Input`, `Textarea`, `Card`.
