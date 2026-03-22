# Data Model: App Premium Users

**Feature**: 018-app-premium-users
**Date**: 2026-03-22

## New Enum: AppUserType

| Value    | Description                          |
|----------|--------------------------------------|
| GUEST    | Default type for mobile-registered users |
| PREMIUM  | Upgraded by admin via dashboard      |

## New Model: AppUser

| Field       | Type         | Constraints                              | Notes                                      |
|-------------|--------------|------------------------------------------|--------------------------------------------|
| id          | UUID         | PK, auto-generated                       | `gen_random_uuid()`                        |
| appId       | UUID         | FK → App.id, NOT NULL                    | Cascade delete when app is deleted         |
| name        | VARCHAR(100) | Optional                                 | Can be set by admin or at registration     |
| email       | VARCHAR(255) | Optional                                 | Admin-managed field                        |
| deviceId    | VARCHAR(255) | NOT NULL                                 | Opaque string from mobile device           |
| userType    | AppUserType  | NOT NULL, default GUEST                  | GUEST or PREMIUM                           |
| tokenHash   | VARCHAR(64)  | Optional, unique                         | SHA-256 hash of the raw token              |
| createdAt   | TIMESTAMP    | NOT NULL, auto                           | `@default(now())`                          |
| updatedAt   | TIMESTAMP    | NOT NULL, auto                           | `@updatedAt`                               |

### Constraints

- **Unique**: `(appId, deviceId)` — one device per app
- **Unique**: `tokenHash` — globally unique (nullable, so NULL != NULL)
- **FK**: `appId` → `App.id` with `onDelete: Cascade`

### Indexes

- `(appId, deviceId)` — unique composite (covers registration dedup lookups)
- `tokenHash` — unique index (covers token resolution lookups)
- `appId` — implicit from FK (covers admin list queries)

## Relationships

```
App (1) ──── (N) AppUser
```

- An App has many AppUsers.
- An AppUser belongs to exactly one App.
- Deleting an App cascades to all its AppUsers.

## State Transitions

```
[Registration]           [Admin Action]          [Re-registration]
     │                        │                        │
     ▼                        ▼                        ▼
  GUEST ──── upgrade ────► PREMIUM            tokenHash replaced
  PREMIUM ── downgrade ──► GUEST              (old token invalidated)
```

- Type transitions (GUEST ↔ PREMIUM) are admin-only operations via the dashboard.
- Token rotation happens on re-registration: new `tokenHash` replaces old one.
- No self-service upgrade path from mobile (admin controls premium status).

## Prisma Schema Addition

```prisma
enum AppUserType {
  GUEST
  PREMIUM
}

model AppUser {
  id        String      @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  appId     String      @db.Uuid @map("app_id")
  name      String?     @db.VarChar(100)
  email     String?     @db.VarChar(255)
  deviceId  String      @db.VarChar(255) @map("device_id")
  userType  AppUserType @default(GUEST) @map("user_type")
  tokenHash String?     @unique @db.VarChar(64) @map("token_hash")
  createdAt DateTime    @default(now()) @map("created_at")
  updatedAt DateTime    @updatedAt @map("updated_at")

  app App @relation(fields: [appId], references: [id], onDelete: Cascade)

  @@unique([appId, deviceId])
  @@map("app_users")
}
```

Also add to the `App` model:
```prisma
model App {
  // ... existing fields ...
  appUsers  AppUser[]   // Add this relation
}
```
