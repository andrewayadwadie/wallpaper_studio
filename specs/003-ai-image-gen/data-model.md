# Data Model: AI Image Generation

**Feature**: 003-ai-image-gen | **Date**: 2026-03-06

---

## New Entities

### GeneratedImage

Represents a completed AI image generation result. Persisted upon successful Cloudinary upload.

**Prisma model** (to be added to `backend/prisma/schema.prisma`):

```prisma
model GeneratedImage {
  id             String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId         String   @db.Uuid
  prompt         String   @db.VarChar(500)
  style          String   @db.VarChar(100)
  size           String   @db.VarChar(50)     // e.g., "1080x1920"
  provider       Provider
  cloudinaryUrl  String                        // permanent HTTPS URL
  cloudinaryId   String                        // Cloudinary public_id for deletion
  aspectRatio    String   @db.VarChar(10)      // "9:16", "1:1", etc.
  createdAt      DateTime @default(now())

  user           User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([createdAt(sort: Desc)])
  @@map("generated_images")
}

enum Provider {
  GEMINI
  NANO_BANANA
}
```

**Field notes**:
- `prompt`: max 500 chars enforced at application layer (FR-002); stored for history display
- `style`: free string matching one of the predefined style keys (validated by Zod at API boundary)
- `size`: display string for UI (e.g., `"1080x1920"`); `aspectRatio` is the actual API value sent to Gemini
- `provider`: enum; allows future additional providers
- `cloudinaryUrl`: the `secure_url` from Cloudinary upload response; permanent, CDN-backed
- `cloudinaryId`: the `public_id` from Cloudinary; stored to enable future deletion via Cloudinary API
- `userId`: FK to `users.id`; all generations are user-scoped for quota tracking

**Indexes**:
- `userId` — for history queries (`WHERE userId = ?`)
- `createdAt DESC` — for ordered history listing

---

### Style (config, no DB table)

Styles are stored as a static configuration array in the backend (returned by `GET /api/v1/ai/styles`).

```typescript
const STYLES = [
  { id: 'minimalist', label: 'Minimalist' },
  { id: 'abstract',   label: 'Abstract'   },
  { id: 'nature',     label: 'Nature'     },
  { id: 'dark',       label: 'Dark'       },
  { id: 'neon',       label: 'Neon'       },
  { id: 'vintage',    label: 'Vintage'    },
] as const;
```

No DB table required (FR-016 says backend-retrievable; static config is sufficient for MVP). Can be migrated to DB in a future iteration without API changes.

---

### Size (config, no DB table)

```typescript
const SIZES = [
  { id: '1080x1920', label: 'Portrait',  width: 1080, height: 1920, aspectRatio: '9:16'  },
  { id: '1080x1080', label: 'Square',    width: 1080, height: 1080, aspectRatio: '1:1'   },
  { id: '1920x1080', label: 'Landscape', width: 1920, height: 1080, aspectRatio: '16:9'  },
  { id: '2160x3840', label: '4K',        width: 2160, height: 3840, aspectRatio: '9:16'  },
] as const;
```

Same rationale as Styles — static config for MVP.

---

## Existing Entities (modified)

### User

Add relation to `GeneratedImage`:

```prisma
model User {
  // ... existing fields ...
  generatedImages GeneratedImage[]  // ADD this relation
}
```

No new columns on the `users` table.

---

## Redis Keys (not DB)

| Key pattern | Type | TTL | Purpose |
|---|---|---|---|
| `ai:cache:{sha256hash}` | String (Cloudinary URL) | 300s (5 min) | Duplicate request cache |
| `quota:generate:{userId}:{YYYY-MM-DD}` | Integer (counter) | Until midnight | Daily generation quota |

---

## Validation Rules (Zod, enforced at API boundary)

```typescript
const GenerateRequestSchema = z.object({
  prompt:   z.string().min(1).max(500),
  style:    z.enum(['minimalist', 'abstract', 'nature', 'dark', 'neon', 'vintage']),
  size:     z.enum(['1080x1920', '1080x1080', '1920x1080', '2160x3840']),
  provider: z.enum(['gemini', 'nanoBanana']),
  category: z.string().uuid().optional(),  // for tagging, not required for generation
});

const GenerateResponseSchema = z.object({
  id:           z.string().uuid(),
  cloudinaryUrl: z.string().url(),
  prompt:       z.string(),
  style:        z.string(),
  size:         z.string(),
  provider:     z.string(),
  createdAt:    z.string().datetime(),
  cached:       z.boolean(),  // true if result came from Redis cache
});
```

