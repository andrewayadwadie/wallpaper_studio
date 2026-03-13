# Data Model: Dashboard Foundation

**Branch**: `001-dashboard-foundation` | **Date**: 2026-03-05

## Entities

---

### User

Represents an admin account. Created only via the `npm run create-admin` CLI script or `seed.sql`. No self-registration.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK, auto-generated | `gen_random_uuid()` |
| `email` | String | UNIQUE, NOT NULL | Normalized to lowercase on write |
| `passwordHash` | String | NOT NULL | bcrypt hash, cost factor 12 minimum |
| `role` | Enum `Role` | NOT NULL, default `ADMIN` | Only `ADMIN` in this spec |
| `failedLoginAttempts` | Int | NOT NULL, default 0 | Incremented on each failed login |
| `lockedUntil` | DateTime? | NULLABLE | Set to `now() + 15min` after 5 failures; NULL = not locked |
| `createdAt` | DateTime | NOT NULL, default `now()` | |
| `updatedAt` | DateTime | NOT NULL, auto-updated | |

**Validation rules**:
- `email` MUST match RFC 5322 format (validated by Zod before persistence)
- `passwordHash` MUST never be returned in any API response
- `failedLoginAttempts` MUST be reset to `0` after successful login
- `lockedUntil` MUST be reset to `NULL` after successful login

**State transitions**:
```
Normal → Locked:   failedLoginAttempts reaches 5 → lockedUntil = now() + 15min
Locked → Normal:   lockedUntil < now() (auto-expiry) OR successful login after expiry
```

---

### RefreshToken

Represents an issued refresh token. Enables explicit revocation and token family invalidation on reuse detection.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK, auto-generated | |
| `userId` | UUID | FK → User.id, NOT NULL | Cascade delete on user deletion |
| `tokenHash` | String | NOT NULL, UNIQUE | SHA-256 hash of the raw token — raw token never stored |
| `expiresAt` | DateTime | NOT NULL | `now() + 7 days` at issue time |
| `revokedAt` | DateTime? | NULLABLE | Set on explicit logout or token rotation |
| `createdAt` | DateTime | NOT NULL, default `now()` | |

**Validation rules**:
- On refresh: look up by `tokenHash` — if `revokedAt IS NOT NULL` → revoke entire token family (all tokens for `userId`) and force logout (reuse detection)
- On logout: set `revokedAt = now()` for the presented token only
- Expired tokens (`expiresAt < now()`) are treated as invalid regardless of `revokedAt`
- A cleanup job (future spec) can delete rows where `expiresAt < now() - 30 days`

**Token family invalidation** (reuse detection):
```
IF token is found AND revokedAt IS NOT NULL:
  → UPDATE RefreshToken SET revokedAt = now() WHERE userId = X AND revokedAt IS NULL
  → Return 401 "Session invalidated due to suspicious activity"
```

---

### Prisma Schema (canonical)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  ADMIN
}

model User {
  id                   String         @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  email                String         @unique
  passwordHash         String
  role                 Role           @default(ADMIN)
  failedLoginAttempts  Int            @default(0)
  lockedUntil          DateTime?
  createdAt            DateTime       @default(now())
  updatedAt            DateTime       @updatedAt
  refreshTokens        RefreshToken[]

  @@map("users")
}

model RefreshToken {
  id         String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId     String    @db.Uuid
  tokenHash  String    @unique
  expiresAt  DateTime
  revokedAt  DateTime?
  createdAt  DateTime  @default(now())
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([tokenHash])
  @@map("refresh_tokens")
}
```

---

## Redis Key Schema

Redis is used for ephemeral state only — not for durable data.

| Key Pattern | Value | TTL | Purpose |
|---|---|---|---|
| `ratelimit:{ip}` | Counter (managed by @fastify/rate-limit) | 60s rolling | IP-based rate limiting |
| `lockout:{userId}` | `"1"` | 900s (15 min) | Account lockout flag |
| `failedAttempts:{userId}` | Integer string | 900s (15 min) | Failed login counter per user |

**Note**: `failedAttempts` and `lockout` keys both use 15-min TTL. On expiry, they are automatically cleared — the lockout self-heals without a background job.

---

## Entity Relationships

```
User (1) ──── (many) RefreshToken
```

No other entities in this foundation spec. Future specs will add: App, Category, Image, Notification.
