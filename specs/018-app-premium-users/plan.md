# Implementation Plan: App Premium Users

**Branch**: `018-app-premium-users` | **Date**: 2026-03-22 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/018-app-premium-users/spec.md`

## Summary

Add per-app user management (guest & premium) with full CRUD in the admin dashboard and token-based identification for mobile APIs. The admin manages users via a new "Users" tab on the app detail page. Mobile apps register with a device ID to receive a long-lived token, which is sent on all subsequent requests to identify user type. A dedicated "check status" endpoint returns the full user profile. All existing mobile endpoints are extended to accept an optional `X-User-Token` header and include `userType` in responses.

## Technical Context

**Language/Version**: TypeScript 5.4+ (Node.js 20 LTS backend, Vite 5 frontend)
**Primary Dependencies**: Fastify 4, Prisma 5, Zod, React 18, TanStack Router/Query, Zustand, Shadcn/ui, Tailwind CSS 3, react-i18next
**Storage**: PostgreSQL 15+ (Prisma ORM), Redis 7+ (rate limiting, sessions)
**Testing**: Manual + TypeScript compilation (`tsc --noEmit`)
**Target Platform**: Web dashboard (admin) + REST API (mobile consumers)
**Project Type**: Web application (monorepo: backend + frontend)
**Performance Goals**: CRUD operations < 5s, user list loads < 2s for 10k users
**Constraints**: No `any` types, Zod validation at all boundaries, layered architecture (routes → controllers → services → DB)
**Scale/Scope**: Per-app users, long-lived tokens, ~10k users per app

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Clean Layered Architecture | PASS | New `app-users` module follows routes → controller → service pattern. No repository layer (matches existing pattern — services call Prisma directly). |
| II. Type-Safety Across the Stack | PASS | All schemas defined with Zod. Types inferred via `z.infer<>`. Prisma model is authoritative for DB types. |
| III. Security by Default | PASS | Admin CRUD protected by `[verifyToken, verifyAdmin]`. Mobile tokens are opaque, hashed in DB (SHA-256). Registration is rate-limited. |
| IV. Observability & Error Handling | PASS | Uses existing `AppError` class. All errors return standard `{ success, data, message }` envelope. |
| V. Localization-First | PASS | All UI strings via i18n keys. New component verified in LTR + RTL. |

No violations. Proceeding to Phase 0.

## Project Structure

### Documentation (this feature)

```text
specs/018-app-premium-users/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── api.md
└── tasks.md             # Phase 2 output (via /speckit.tasks)
```

### Source Code (repository root)

```text
backend/
├── prisma/
│   └── migrations/YYYYMMDD_add_app_users/
│       └── migration.sql
├── src/
│   ├── modules/
│   │   ├── app-users/
│   │   │   ├── app-users.routes.ts      # Admin CRUD routes
│   │   │   ├── app-users.controller.ts  # Request handlers
│   │   │   ├── app-users.schema.ts      # Zod schemas
│   │   │   └── app-users.service.ts     # Business logic + Prisma
│   │   └── mobile/
│   │       ├── mobile.routes.ts         # + registration, status check
│   │       ├── mobile.controller.ts     # + user endpoints
│   │       └── mobile.schema.ts         # + user schemas
│   └── shared/
│       └── middleware/
│           └── resolveUserToken.ts      # Optional token resolution hook

frontend/
├── src/
│   ├── features/
│   │   └── apps-management/
│   │       ├── api/
│   │       │   └── appUsersApi.ts       # API client + interfaces
│   │       ├── components/
│   │       │   ├── UserList.tsx          # Users tab content
│   │       │   ├── UserCard.tsx          # Individual user row
│   │       │   ├── UserFormModal.tsx     # Create/edit modal
│   │       │   └── UserDeleteDialog.tsx  # Delete confirmation
│   │       └── hooks/
│   │           ├── useAppUsers.ts        # List query
│   │           ├── useCreateAppUser.ts   # Create mutation
│   │           ├── useUpdateAppUser.ts   # Update mutation
│   │           └── useDeleteAppUser.ts   # Delete mutation
│   └── shared/
│       └── i18n/locales/
│           ├── en/common.json           # + app-users keys
│           └── ar/common.json           # + app-users keys

backend/postman/
└── wallpaper-studio.json               # + App Users (Admin) + Mobile User endpoints
```

**Structure Decision**: App users are a sub-feature of apps-management, so frontend components live under `features/apps-management/` (not a separate feature folder). Backend gets a dedicated `modules/app-users/` module for clean separation. Mobile user endpoints extend the existing `modules/mobile/` module. A shared `resolveUserToken` middleware (Fastify `onRequest` hook) handles optional token resolution for all mobile routes.

## Complexity Tracking

No constitution violations — table not required.
