# Data Model: Unsplash Topic Browser

**Branch**: `006-unsplash-topic-browser` | **Date**: 2026-03-09

---

## New Prisma Model

### ImageAssignment

Represents an admin's decision to assign an Unsplash photo to a specific app category. Stores the Unsplash CDN URL directly (no Cloudinary re-upload). Enforces uniqueness to prevent the same photo appearing twice in the same category.

```prisma
model ImageAssignment {
  id               String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  unsplashId       String   @db.VarChar(50)       -- Unsplash photo ID (used for duplicate check)
  imageUrl         String                          -- full-resolution Unsplash CDN URL
  thumbUrl         String                          -- thumbnail URL (regular size)
  photographerName String   @db.VarChar(200)
  photographerUrl  String                          -- link to photographer's Unsplash profile
  description      String?  @db.VarChar(1000)
  width            Int
  height           Int
  isTopRated       Boolean  @default(false)
  categoryId       String   @db.Uuid
  assignedById     String   @db.Uuid
  assignedAt       DateTime @default(now())

  category     Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  assignedBy   User     @relation(fields: [assignedById], references: [id], onDelete: Cascade)

  @@unique([unsplashId, categoryId])   -- prevents same photo in same category twice
  @@index([categoryId])
  @@index([isTopRated])
  @@index([assignedAt(sort: Desc)])
  @@map("image_assignments")
}
```

**Validation rules**:
- `unsplashId`: required, max 50 chars
- `imageUrl`, `thumbUrl`, `photographerUrl`: must be valid URLs
- `photographerName`: required, max 200 chars
- `width`, `height`: positive integers
- `isTopRated`: defaults to `false`; set to `true` when admin checks "Top Rated"
- `@@unique([unsplashId, categoryId])`: Prisma throws `P2002` on violation → mapped to HTTP 409

---

## Prerequisite Models (from SPEC 005 or created here if 005 not implemented)

If SPEC 005 (`005-unsplash-browser`) has already been implemented, `App` and `Category` tables exist. If not, they must be created in this migration.

```prisma
model App {
  id          String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  name        String     @db.VarChar(100)
  description String?    @db.VarChar(500)
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  categories  Category[]

  @@index([name])
  @@map("apps")
}

model Category {
  id               String            @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  name             String            @db.VarChar(100)
  appId            String            @db.Uuid
  createdAt        DateTime          @default(now())
  updatedAt        DateTime          @updatedAt
  app              App               @relation(fields: [appId], references: [id], onDelete: Cascade)
  imageAssignments ImageAssignment[]

  @@index([appId])
  @@map("categories")
}
```

---

## Existing Model Additions

The `User` model requires a new relation:

```prisma
model User {
  // ... existing fields ...
  imageAssignments ImageAssignment[]   // NEW
}
```

---

## External (Runtime-Only) Types

Not persisted — returned from Unsplash API and passed through backend to frontend.

### UnsplashTopic

```typescript
interface UnsplashTopic {
  id: string
  slug: string
  title: string
  totalPhotos: number
  coverPhoto: {
    urls: { thumb: string; regular: string }
  } | null
}
```

### UnsplashPhoto

```typescript
interface UnsplashPhoto {
  id: string
  description: string | null
  width: number
  height: number
  downloads: number           // total downloads on Unsplash (shown on card + detail)
  urls: {
    full: string
    regular: string
    thumb: string
  }
  links: {
    download_location: string  // REQUIRED for ToS trigger call
  }
  user: {
    name: string
    links: { html: string }    // photographer profile URL
  }
}
```

---

## Entity Relationship Summary

```
User ──────────────────── ImageAssignment
  1                              N
                                 │
App ──── Category ───────────────┘
  1        N
           │
           └── [also] UnsplashSavedImage (from SPEC 005, if implemented)
```

- One `App` has many `Category` records
- One `Category` holds many `ImageAssignment` records
- One `User` creates many `ImageAssignment` records
- `@@unique([unsplashId, categoryId])` enforces no-duplicate rule (FR-010a)
- Deleting a `Category` cascades to its `ImageAssignment` records

---

## Migration Notes

- Migration name: `add_image_assignments`
- If SPEC 005 already ran: only `image_assignments` table is new; `apps` and `categories` already exist
- If SPEC 005 has NOT run: migration must also create `apps` and `categories` tables
- Add `imageAssignments` virtual relation to `User` (no column in DB — Prisma relation only)
- The `@@unique([unsplashId, categoryId])` constraint is enforced at PostgreSQL level
