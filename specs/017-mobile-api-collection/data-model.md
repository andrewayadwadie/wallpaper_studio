# Data Model: Mobile API Collection & Documentation

## Overview

**No new entities or schema changes required.** This feature reuses existing Prisma models. The mobile API endpoints read from the same tables as the admin API — only the response shape changes.

## Existing Entities (Read-Only Access)

### App
| Field | Type | Mobile API Exposure |
|-------|------|---------------------|
| id | UUID | Yes — primary identifier in URL path |
| name | String | Yes |
| description | String? | Yes |
| platform | Platform enum | Yes |
| about | Text? | Yes |
| privacyPolicy | Text? | Yes |
| termsOfUse | Text? | Yes |
| androidShareLink | Text? | Yes |
| iphoneShareLink | Text? | Yes |
| contactEmail | String? | Yes |
| categories | Category[] | Yes — nested in app data response |

### Category
| Field | Type | Mobile API Exposure |
|-------|------|---------------------|
| id | UUID | Yes |
| name | String | Yes |
| type | CategoryType | Yes (IMAGES, VIDEOS, IMAGE_CLASSIFICATION) |
| displayOrder | Int | Yes |
| appId | UUID | No — implied by URL path |
| _count.imageAssignments | Int | Yes — combined as `imageCount` |
| _count.uploadedImages | Int | Yes — combined as `imageCount` |

### Content Item (ImageAssignment + UploadedImage combined)
| Field | Type | Mobile API Exposure |
|-------|------|---------------------|
| id | UUID | Yes |
| imageUrl / storageUrl | String | Yes — unified as `url` |
| thumbUrl | String | Yes |
| isTopRated | Boolean | Yes |
| mediaType | MediaType | Yes (IMAGE or VIDEO) |
| classificationId | UUID? | Yes — for IMAGE_CLASSIFICATION categories |
| classificationName | String? | Yes — for IMAGE_CLASSIFICATION categories |
| classificationThumbnailUrl | String? | Yes — for IMAGE_CLASSIFICATION categories |
| assignedAt / createdAt | DateTime | Yes — unified as `createdAt` |

### Classification
| Field | Type | Mobile API Exposure |
|-------|------|---------------------|
| id | UUID | Yes |
| name | String | Yes |
| thumbnailUrl | String | Yes |
| _count.uploadedImages | Int | Yes — as `itemCount` |

## Relationships

```
App (1) ──→ (M) Category (1) ──→ (M) ImageAssignment (Unsplash images)
                           (1) ──→ (M) UploadedImage (device uploads)
                           (1) ──→ (M) Classification (1) ──→ (M) UploadedImage
```

## Notes

- All mobile API access is **read-only** — no write operations on any entity.
- The mobile controller combines `ImageAssignment` and `UploadedImage` into a unified content item shape (already done by `getCategoryImages` service function).
- Classification thumbnail URL must be added to the existing `getCategoryImages` query's classification include (currently only selects `id` and `name`).
