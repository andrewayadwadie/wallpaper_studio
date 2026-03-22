# Implementation Plan: Replace Cloudinary with Cloudflare R2 Object Storage

**Branch**: `016-cloudflare-r2-storage` | **Date**: 2026-03-17 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/016-cloudflare-r2-storage/spec.md`

## Summary

Replace all Cloudinary file storage with Cloudflare R2 using the S3-compatible API (`@aws-sdk/client-s3`). The upload service is the single integration point — swap the Cloudinary branch for R2 `PutObjectCommand`, construct public URLs from a configured `R2_PUBLIC_URL` base. Rename `cloudinaryUrl`/`cloudinaryId` columns in `generated_images` to `storage_url`/`storage_id` via a Prisma migration. Remove the `cloudinary` npm package and all associated config. Frontend references update from `cloudinaryUrl` to `storageUrl`.

## Technical Context

**Language/Version**: TypeScript 5.4+ (Node.js 20 LTS)
**Primary Dependencies**: Fastify 4, Prisma 5, `@aws-sdk/client-s3` (new), Zod, ioredis
**Storage**: PostgreSQL 15+ (Docker port 5400), Cloudflare R2 (S3-compatible)
**Testing**: Manual verification (project does not yet have automated test runner in CI)
**Target Platform**: Linux server / Windows dev
**Project Type**: Web service (monorepo: backend + frontend)
**Performance Goals**: Upload + URL return < 2 seconds
**Constraints**: R2 public bucket domain for URL construction, existing local storage provider preserved
**Scale/Scope**: Single admin user, ~100s of files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Clean Layered Architecture | PASS | Upload service stays in `shared/services/`, R2 client in `shared/lib/`. No cross-layer shortcuts. |
| II. Type-Safety Across the Stack | PASS | New R2 config validated via Zod. `StorageResult` interface unchanged. All types inferred from Zod/Prisma. |
| III. Security by Default | PASS | R2 credentials via env vars, never committed. Existing auth/rate-limit unchanged. |
| IV. Observability & Error Handling | PASS | R2 upload failures logged at `error` level, return 503 `STORAGE_UNAVAILABLE` via `AppError`. |
| V. Localization-First | PASS | No new UI strings — this is a backend storage swap. Existing i18n unaffected. |

All gates pass. No violations to justify.

## Project Structure

### Documentation (this feature)

```text
specs/016-cloudflare-r2-storage/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── api.md           # API contract changes (field renames)
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
backend/
├── prisma/
│   ├── schema.prisma                          # Rename cloudinaryUrl → storageUrl, cloudinaryId → storageId
│   └── migrations/
│       └── 20260317_rename_cloudinary_r2/     # Column rename migration
├── src/
│   ├── shared/
│   │   ├── lib/
│   │   │   ├── r2.ts                          # NEW: S3Client configured for R2
│   │   │   └── cloudinary.ts                  # DELETE
│   │   ├── config/
│   │   │   └── env.ts                         # Replace CLOUDINARY_* with R2_* vars
│   │   └── services/
│   │       └── upload.service.ts              # Replace Cloudinary branch with R2 PutObject
│   └── modules/
│       └── ai/
│           ├── ai.service.ts                  # Replace cloudinary import with r2/upload service
│           └── ai.repository.ts               # Rename cloudinaryUrl → storageUrl, cloudinaryId → storageId
├── .env.example                               # Replace CLOUDINARY vars with R2 vars
└── package.json                               # Remove cloudinary, add @aws-sdk/client-s3

frontend/
└── src/
    └── features/
        └── ai-generate/
            ├── api/aiApi.ts                   # Rename cloudinaryUrl → storageUrl
            ├── components/
            │   ├── GeneratedImagePreview.tsx   # Use storageUrl
            │   └── GenerationHistory.tsx       # Use storageUrl
            └── pages/AiGeneratePage.tsx        # Use storageUrl (via parent)
```

**Structure Decision**: Existing monorepo structure preserved. Only the storage integration layer changes — `shared/lib/r2.ts` replaces `shared/lib/cloudinary.ts`, and `upload.service.ts` swaps its Cloudinary branch for R2.
