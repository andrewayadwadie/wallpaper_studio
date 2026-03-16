# Data Model: Enhanced Apps & Media Classification

**Feature**: `015-apps-media-classification` | **Date**: 2026-03-16

## New Enums

### CategoryType

| Value                  | Description                                    |
|------------------------|------------------------------------------------|
| `IMAGES`               | Category accepts image files only              |
| `VIDEOS`               | Category accepts video files only              |
| `IMAGE_CLASSIFICATION` | Category groups images by named classifications |

### MediaType

| Value   | Description                |
|---------|----------------------------|
| `IMAGE` | Uploaded file is an image  |
| `VIDEO` | Uploaded file is a video   |

## Modified Entities

### App (extended)

**Table**: `apps`

| Field              | Type         | Constraints       | Notes                          |
|--------------------|--------------|--------------------|--------------------------------|
| `id`               | UUID         | PK                 | *Existing*                     |
| `name`             | VARCHAR(100) | UNIQUE, NOT NULL   | *Existing*                     |
| `description`      | VARCHAR(500) | NULLABLE           | *Existing*                     |
| `platform`         | Platform     | DEFAULT BOTH       | *Existing*                     |
| `about`            | TEXT         | NULLABLE           | **NEW** — app about/description |
| `privacyPolicy`    | TEXT         | NULLABLE           | **NEW** — privacy policy text  |
| `termsOfUse`       | TEXT         | NULLABLE           | **NEW** — terms of use text    |
| `androidShareLink` | TEXT         | NULLABLE           | **NEW** — Android sharing URL  |
| `iphoneShareLink`  | TEXT         | NULLABLE           | **NEW** — iPhone sharing URL   |
| `contactEmail`     | VARCHAR(255) | NULLABLE           | **NEW** — contact/feedback email |
| `createdAt`        | TIMESTAMP    | DEFAULT now()      | *Existing*                     |
| `updatedAt`        | TIMESTAMP    | @updatedAt         | *Existing*                     |

**Validation rules**:
- `androidShareLink`, `iphoneShareLink`: Valid URL format when provided (Zod `.url()`)
- `contactEmail`: Valid email format when provided (Zod `.email()`)
- `about`, `privacyPolicy`, `termsOfUse`: Plain text, no length limit at DB level

### Category (extended)

**Table**: `categories`

| Field          | Type         | Constraints                        | Notes                        |
|----------------|--------------|------------------------------------|------------------------------|
| `id`           | UUID         | PK                                 | *Existing*                   |
| `name`         | VARCHAR(100) | NOT NULL                           | *Existing*                   |
| `appId`        | UUID         | FK → App, CASCADE                  | *Existing*                   |
| `displayOrder` | INT          | DEFAULT 0                          | *Existing*                   |
| `type`         | CategoryType | NOT NULL, DEFAULT IMAGES           | **NEW** — immutable after creation |
| `createdAt`    | TIMESTAMP    | DEFAULT now()                      | *Existing*                   |
| `updatedAt`    | TIMESTAMP    | @updatedAt                         | *Existing*                   |

**Constraints**:
- Unique: `(name, appId)` — *existing, unchanged*
- `type` is set at creation and MUST NOT be updatable (enforced in service layer, not DB)

**Migration behavior**: Existing rows get `type = IMAGES` via column default.

### UploadedImage (extended)

**Table**: `uploaded_images`

| Field              | Type      | Constraints               | Notes                                  |
|--------------------|-----------|---------------------------|----------------------------------------|
| `id`               | UUID      | PK                        | *Existing*                             |
| `userId`           | UUID      | FK → User, CASCADE        | *Existing*                             |
| `categoryId`       | UUID      | FK → Category, CASCADE    | *Existing*                             |
| `storageUrl`       | TEXT      | NOT NULL                  | *Existing*                             |
| `thumbUrl`         | TEXT      | NOT NULL                  | *Existing*                             |
| `mimeType`         | VARCHAR(100) | NOT NULL               | *Existing*                             |
| `sizeBytes`        | INT       | NOT NULL                  | *Existing*                             |
| `isTopRated`       | BOOLEAN   | DEFAULT false             | *Existing*                             |
| `source`           | VARCHAR(20) | DEFAULT 'upload'        | *Existing*                             |
| `mediaType`        | MediaType | NOT NULL, DEFAULT IMAGE   | **NEW** — distinguishes image vs video |
| `classificationId` | UUID      | FK → Classification, NULLABLE, SET NULL | **NEW** — links to classification |
| `createdAt`        | TIMESTAMP | DEFAULT now()             | *Existing*                             |

**Migration behavior**: Existing rows get `mediaType = IMAGE` via column default. `classificationId` is nullable (null for non-classification uploads).

**Indexes** (new):
- `classificationId` — for querying images by classification

## New Entities

### Classification

**Table**: `classifications`

| Field          | Type         | Constraints                    | Notes                             |
|----------------|--------------|--------------------------------|-----------------------------------|
| `id`           | UUID         | PK, DEFAULT uuid_generate_v4() |                                   |
| `name`         | VARCHAR(200) | NOT NULL                       | Classification name               |
| `thumbnailUrl` | TEXT         | NOT NULL                       | Cloudinary URL for thumbnail      |
| `categoryId`   | UUID         | FK → Category, CASCADE         | Parent category (must be IMAGE_CLASSIFICATION type) |
| `createdAt`    | TIMESTAMP    | DEFAULT now()                  |                                   |
| `updatedAt`    | TIMESTAMP    | @updatedAt                     |                                   |

**Constraints**:
- Unique: `(name, categoryId)` — classification names unique within a category
- `categoryId` must reference a Category with `type = IMAGE_CLASSIFICATION` (enforced in service layer)

**Indexes**:
- `categoryId` — for querying classifications by category
- Unique: `(name, categoryId)` — prevents duplicate names per category

## Entity Relationships

```
App (1) ─── (*) Category
                  │
                  ├── type = IMAGES ─── (*) UploadedImage (mediaType=IMAGE)
                  │                     (*) ImageAssignment
                  │
                  ├── type = VIDEOS ─── (*) UploadedImage (mediaType=VIDEO)
                  │
                  └── type = IMAGE_CLASSIFICATION
                        │
                        ├── (*) Classification (1) ─── (*) UploadedImage (mediaType=IMAGE, classificationId=FK)
                        │
                        └── (*) ImageAssignment (legacy, no classification grouping)
```

**Cascade rules**:
- Delete App → Delete all Categories → Delete all Classifications + ImageAssignments + UploadedImages
- Delete Category → Delete all Classifications (if IMAGE_CLASSIFICATION) + all ImageAssignments + all UploadedImages
- Delete Classification → Delete all UploadedImages linked to it (via SET NULL + service-level cleanup) OR cascade delete

**Recommended cascade for Classification**: Use `onDelete: Cascade` on `UploadedImage.classificationId` to auto-delete images when a classification is deleted. This matches the spec requirement (FR-012) and is simpler than manual cleanup.

**Alternative**: Use `onDelete: SetNull` and handle deletion in the service layer. This preserves orphaned images but contradicts the spec which says "all images in the classification are permanently deleted."

**Decision**: Use `onDelete: Cascade` for `UploadedImage.classificationId → Classification.id` to ensure all images are deleted when their classification is deleted.

## Prisma Schema Changes (Preview)

```prisma
enum CategoryType {
  IMAGES
  VIDEOS
  IMAGE_CLASSIFICATION
}

enum MediaType {
  IMAGE
  VIDEO
}

model App {
  // ... existing fields ...
  about            String?   @db.Text
  privacyPolicy    String?   @db.Text @map("privacy_policy")
  termsOfUse       String?   @db.Text @map("terms_of_use")
  androidShareLink String?   @db.Text @map("android_share_link")
  iphoneShareLink  String?   @db.Text @map("iphone_share_link")
  contactEmail     String?   @db.VarChar(255) @map("contact_email")
}

model Category {
  // ... existing fields ...
  type             CategoryType @default(IMAGES)
  classifications  Classification[]
}

model Classification {
  id            String   @id @default(uuid()) @db.Uuid
  name          String   @db.VarChar(200)
  thumbnailUrl  String   @db.Text @map("thumbnail_url")
  categoryId    String   @db.Uuid @map("category_id")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  category       Category        @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  uploadedImages UploadedImage[]

  @@unique([name, categoryId])
  @@index([categoryId])
  @@map("classifications")
}

model UploadedImage {
  // ... existing fields ...
  mediaType        MediaType @default(IMAGE) @map("media_type")
  classificationId String?   @db.Uuid @map("classification_id")

  classification   Classification? @relation(fields: [classificationId], references: [id], onDelete: Cascade)

  @@index([classificationId])
}
```

## State Transitions

### Category Lifecycle

```
Created (type set) → Active (type immutable) → Deleted (cascade)
```
- Type is set once at creation and never changes
- No draft/published states — categories are immediately active

### Classification Lifecycle

```
Created (name + thumbnail) → Active → Updated (name/thumbnail) → Deleted (cascade images)
```

### Upload Flow State

```
[Media Type Selected] → [File Selected] → [App Selected] → [Category Selected]
                                                                    │
                                              ┌────────────────────┤
                                              ▼                    ▼
                                    [Classification Selected]  [Ready to Upload]
                                    (if IMAGE_CLASSIFICATION)
                                              │
                                              ▼
                                       [Ready to Upload]
```
