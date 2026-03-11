# Data Model: Apps and Categories Management (SPEC 007)

## Overview

This spec extends the existing schema with three changes:
1. Add `platform` field + `Platform` enum to the existing `App` model
2. Add `displayOrder` field + uniqueness constraint to the existing `Category` model
3. Add new `AuditLog` model

No new join tables are required. All cascade rules are already defined by the existing `onDelete: Cascade` constraints on `Category → App` and `ImageAssignment → Category`.

---

## Entity: App (extended)

**Table**: `apps`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK, default gen_random_uuid() | |
| name | VARCHAR(100) | NOT NULL, UNIQUE | Global uniqueness enforced (clarification Q1) |
| description | VARCHAR(500) | nullable | |
| platform | Platform enum | NOT NULL, default BOTH | `ANDROID \| IOS \| BOTH` |
| createdAt | DateTime | NOT NULL, default now() | |
| updatedAt | DateTime | NOT NULL, auto-updated | |

**Relations**: Has many `Category` (cascade delete)

**New indexes**: `@@unique([name])` (replacing the existing `@@index([name])`)

**Validation rules**:
- `name`: 1–100 chars, trimmed, must be unique across all apps (case-insensitive check in service)
- `description`: 0–500 chars, optional
- `platform`: one of `ANDROID`, `IOS`, `BOTH`

---

## Entity: Category (extended)

**Table**: `categories`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK, default gen_random_uuid() | |
| name | VARCHAR(100) | NOT NULL | Unique per app (clarification Q3) |
| appId | UUID | NOT NULL, FK → apps.id | Cascade delete |
| displayOrder | INT | NOT NULL, default 0 | Non-negative; ties broken by `createdAt` |
| createdAt | DateTime | NOT NULL, default now() | |
| updatedAt | DateTime | NOT NULL, auto-updated | |

**Relations**: Belongs to `App`; has many `ImageAssignment` (cascade delete)

**New constraints**: `@@unique([name, appId])`, `@@index([displayOrder])`

**Validation rules**:
- `name`: 1–100 chars, trimmed, unique within the same app
- `displayOrder`: integer ≥ 0
- `appId`: must reference an existing app

---

## Entity: ImageAssignment (unchanged)

**Table**: `image_assignments` — no schema changes in this spec.

| Field | Type | Notes |
|---|---|---|
| id | UUID | PK |
| unsplashId | VARCHAR(50) | Unsplash photo ID |
| imageUrl | String | Unsplash CDN URL (full) |
| thumbUrl | String | Unsplash CDN URL (thumb) |
| photographerName | VARCHAR(200) | |
| photographerUrl | String | |
| description | VARCHAR(1000) | nullable |
| width | INT | |
| height | INT | |
| isTopRated | BOOLEAN | default false |
| categoryId | UUID | FK → categories.id, cascade delete |
| assignedById | UUID | FK → users.id, cascade delete |
| assignedAt | DateTime | default now() |

**Unique constraint**: `(unsplashId, categoryId)` — an image can only be assigned once per category.

**Move constraint** (enforced in service, not DB): when `categoryId` is updated, new category must belong to the same app as the old category.

**Storage note**: Images are Unsplash-hosted (no Cloudinary copy). Deleting an `ImageAssignment` removes only the DB record — there is no external storage deletion required (see research.md Decision 1).

---

## Entity: AuditLog (new)

**Table**: `audit_logs`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | UUID | PK, default gen_random_uuid() | |
| actorId | UUID | NOT NULL | User ID — stored as plain field, no FK (survives user deletion) |
| action | VARCHAR(100) | NOT NULL | e.g. `DELETE_APP`, `DELETE_CATEGORY`, `DELETE_IMAGE` |
| resourceType | VARCHAR(50) | NOT NULL | `app`, `category`, `image` |
| resourceId | UUID | NOT NULL | ID of the deleted resource |
| createdAt | DateTime | NOT NULL, default now() | |

**Indexes**: `@@index([actorId])`, `@@index([createdAt(sort: Desc)])`

**No FK constraint on actorId** — audit records must survive user deletion. The actorId is recorded for accountability but not enforced as a referential constraint.

**No updates or deletes** — audit_logs is append-only. No service method exists to modify or delete audit records.

---

## Migration Summary

**Migration name**: `add_platform_displayorder_auditlog`

Changes from current schema:
1. Create `Platform` enum with values `ANDROID`, `IOS`, `BOTH`
2. Add `platform Platform NOT NULL DEFAULT 'BOTH'` column to `apps`
3. Change `@@index([name])` on `apps` to `@@unique([name])`
4. Add `displayOrder INT NOT NULL DEFAULT 0` column to `categories`
5. Add `@@unique([name, appId])` constraint to `categories`
6. Add `@@index([displayOrder])` to `categories`
7. Create `audit_logs` table with all fields and indexes

---

## Entity Relationship Summary

```
App (1) ──── (N) Category (1) ──── (N) ImageAssignment
                                           │
                                     assignedBy
                                           │
                                         User

AuditLog ─── actorId (soft ref, no FK) ──→ User
```
