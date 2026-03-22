# Research: Mobile API Collection & Documentation

## Decision 1: Public API Route Prefix

**Decision**: Use `/api/v1/mobile/` prefix for all public mobile endpoints.
**Rationale**: Cleanly separates public (unauthenticated) endpoints from admin (authenticated) endpoints. Mobile developers get a clear namespace. The existing `/api/v1/apps/:id/profile` public endpoint is an outlier — the new prefix normalizes the pattern.
**Alternatives considered**:
- `/api/v1/public/` — too generic, doesn't communicate the audience
- `/api/v1/apps/:id/...` without auth — mixing public and admin under same prefix is confusing
- `/api/v2/` — implies a version bump which this isn't

## Decision 2: Reuse Existing Service Layer vs. New Services

**Decision**: Call existing service functions directly from the mobile controller — no new service layer.
**Rationale**: The existing services (`getApp`, `listCategories`, `getCategoryImages`, `listClassifications`) already return all the data mobile endpoints need. Creating wrapper services would violate the "don't add abstractions for one-time operations" principle. The mobile controller maps responses to a mobile-friendly shape.
**Alternatives considered**:
- New `mobile.service.ts` — unnecessary abstraction since no new business logic exists
- Direct Prisma queries in controller — violates Clean Layered Architecture (controller must not access DB directly)

## Decision 3: Response Shape for Mobile

**Decision**: Transform existing service responses into flatter, mobile-optimized shapes in the controller.
**Rationale**: Mobile clients benefit from simpler, flatter JSON. The admin API returns `_count` objects, nested includes, and fields like `assignedById` that mobile apps don't need. The mobile controller selects only relevant fields and renames for clarity (e.g., `_count.uploadedImages` → `itemCount`).
**Alternatives considered**:
- Return raw service output — exposes internal naming conventions and unnecessary fields
- GraphQL — over-engineering for a read-only content delivery API

## Decision 4: Postman Collection Approach

**Decision**: Manually craft a comprehensive Postman collection JSON covering all existing admin endpoints AND new mobile endpoints, with descriptions and example responses.
**Rationale**: The existing `backend/postman/wallpaper-studio.json` is outdated. A complete rewrite organized by logical folders (Auth, Apps, Categories, Content, AI, Unsplash, Mobile) gives mobile developers a one-stop reference. Each request includes descriptions and documented parameters.
**Alternatives considered**:
- Auto-generate from OpenAPI spec — would require adding an OpenAPI plugin to Fastify, which is out of scope
- Update existing collection incrementally — the existing collection is too outdated; a fresh build is cleaner

## Decision 5: Classification Thumbnail URL in Content Items

**Decision**: For IMAGE_CLASSIFICATION categories, the content endpoint response includes `classificationId`, `classificationName`, and `classificationThumbnailUrl` directly on each content item.
**Rationale**: The existing `getCategoryImages` service already returns `classificationId` and `classificationName`. The classification's `thumbnailUrl` needs to be joined — this can be done by including the classification relation in the existing query (already included via `include: { classification: { select: { id: true, name: true } } }`). We just need to add `thumbnailUrl` to the select.
**Alternatives considered**:
- Separate request per classification — N+1 problem, poor mobile UX
- Only include classificationId and let mobile call the classifications list endpoint — adds unnecessary round trips
