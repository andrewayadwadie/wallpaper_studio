# Data Model: Unsplash Image Browser

**Branch**: `005-unsplash-browser` | **Date**: 2026-03-09

---

## New Prisma Models

### App

Represents a wallpaper application managed in Wallpaper Studio. An App is the top-level grouping that contains one or more Categories.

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
```

**Validation rules**:
- `name`: required, 1–100 characters, must be unique per app

---

### Category

A named grouping within an App that holds saved images.

```prisma
model Category {
  id                String               @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  name              String               @db.VarChar(100)
  appId             String               @db.Uuid
  createdAt         DateTime             @default(now())
  updatedAt         DateTime             @updatedAt
  app               App                  @relation(fields: [appId], references: [id], onDelete: Cascade)
  unsplashImages    UnsplashSavedImage[]

  @@index([appId])
  @@map("categories")
}
```

**Validation rules**:
- `name`: required, 1–100 characters
- `appId`: must reference an existing App

---

### UnsplashSavedImage

Represents an Unsplash photo saved by an admin into a specific app category. Stores the Unsplash CDN URL directly (no re-upload to Cloudinary).

```prisma
model UnsplashSavedImage {
  id               String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  unsplashId       String   @db.VarChar(50)
  imageUrl         String                        -- full-resolution Unsplash CDN URL
  thumbUrl         String                        -- thumbnail URL
  photographerName String   @db.VarChar(200)
  photographerUrl  String                        -- link to photographer's Unsplash profile
  description      String?  @db.VarChar(1000)
  width            Int
  height           Int
  categoryId       String   @db.Uuid
  savedById        String   @db.Uuid
  savedAt          DateTime @default(now())

  category  Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  savedBy   User     @relation(fields: [savedById], references: [id], onDelete: Cascade)

  @@index([categoryId])
  @@index([unsplashId])
  @@index([savedAt(sort: Desc)])
  @@map("unsplash_saved_images")
}
```

**Validation rules**:
- `unsplashId`: required, max 50 chars (Unsplash photo IDs are alphanumeric strings)
- `imageUrl`, `thumbUrl`, `photographerUrl`: must be valid URLs
- `photographerName`: required, max 200 chars
- `width`, `height`: positive integers (original photo dimensions in pixels)
- Duplicates are **allowed** (same Unsplash image can be saved to the same or different category multiple times — per spec edge case decision)

---

## External (Runtime-Only) Types

These types are NOT persisted in the database. They are returned from the Unsplash API and passed through the backend to the frontend.

### UnsplashPhoto (API response shape)

```typescript
interface UnsplashPhoto {
  id: string
  description: string | null
  width: number
  height: number
  likes: number
  urls: {
    raw: string
    full: string
    regular: string
    small: string
    thumb: string
  }
  links: {
    download_location: string   // REQUIRED for ToS trigger call
  }
  user: {
    name: string
    links: { html: string }     // photographer profile URL
  }
}
```

### UnsplashCollection (API response shape)

```typescript
interface UnsplashCollection {
  id: string
  title: string
  description: string | null
  total_photos: number
  cover_photo: UnsplashPhoto | null
}
```

---

## Existing Models — Required Additions

The `User` model needs a new relation added:

```prisma
model User {
  // ... existing fields ...
  unsplashSavedImages  UnsplashSavedImage[]   // NEW
}
```

---

## Entity Relationship Summary

```
User ──────────────────────── UnsplashSavedImage
  1                                   N
                                      │
App ──── Category ────────────────────┘
  1        N
```

- One `User` can save many `UnsplashSavedImage` records
- One `App` has many `Category` records
- One `Category` holds many `UnsplashSavedImage` records
- Deleting an `App` cascades to its `Category` records
- Deleting a `Category` cascades to its `UnsplashSavedImage` records
- Deleting a `User` cascades to their `UnsplashSavedImage` records

---

## Migration Notes

- New migration required: `add_unsplash_browser_models`
- Migration adds: `apps`, `categories`, `unsplash_saved_images` tables
- Adds new relation column `unsplashSavedImages` to `User` (no column in DB — Prisma relation only)
- No changes to existing tables beyond the virtual relation on `User`
