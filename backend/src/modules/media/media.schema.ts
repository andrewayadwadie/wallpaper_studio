import { z } from 'zod'

/**
 * A category's media is the union of two record stores: administrator uploads
 * (`uploaded_images`) and assigned stock images (`image_assignments`). Their id
 * spaces are separate, so identity is always the pair (source, id) — never a
 * bare id (spec FR-018a).
 */
export const MediaSourceSchema = z.enum(['upload', 'unsplash'])

export const MediaRefSchema = z.object({
  source: MediaSourceSchema,
  id: z.string().uuid(),
})

/** `'unassigned'` addresses uploads in a classification category with no sub-category. */
export const ClassificationSelectorSchema = z.union([
  z.string().uuid(),
  z.literal('unassigned'),
  z.null(),
])

export const LevelScopeSchema = z.object({
  appId: z.string().uuid(),
  categoryId: z.string().uuid(),
  classificationId: ClassificationSelectorSchema.default(null),
})

export const MediaItemSchema = z.object({
  source: MediaSourceSchema,
  id: z.string().uuid(),
  imageUrl: z.string(),
  thumbUrl: z.string(),
  title: z.string().nullable(),
  isTopRated: z.boolean(),
  classificationId: z.string().uuid().nullable(),
  createdAt: z.string().datetime(),
})

export const GroupItemSchema = z.object({
  kind: z.enum(['classification', 'unassigned']),
  id: z.string().uuid().nullable(),
  name: z.string().nullable(),
  thumbnailUrl: z.string().nullable(),
  itemCount: z.number().int().nonnegative(),
})

export const LevelSummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  type: z.enum(['IMAGES', 'VIDEOS', 'IMAGE_CLASSIFICATION']),
  classificationId: z.string().nullable(),
})

export const ChildrenQuerySchema = z.object({
  classificationId: z.union([z.string().uuid(), z.literal('unassigned')]).optional(),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(60),
})

export const ChildrenParamsSchema = z.object({
  appId: z.string().uuid(),
  categoryId: z.string().uuid(),
})

export const MediaChildrenResponseSchema = z.object({
  kind: z.literal('MEDIA'),
  level: LevelSummarySchema,
  total: z.number().int().nonnegative(),
  items: z.array(MediaItemSchema),
  nextCursor: z.string().nullable(),
})

export const GroupsChildrenResponseSchema = z.object({
  kind: z.literal('GROUPS'),
  level: LevelSummarySchema,
  total: z.number().int().nonnegative(),
  items: z.array(GroupItemSchema),
  nextCursor: z.null(),
})

export const ChildrenResponseSchema = z.discriminatedUnion('kind', [
  MediaChildrenResponseSchema,
  GroupsChildrenResponseSchema,
])

export const FAILURE_REASONS = [
  'NOT_FOUND',
  'WRONG_APP',
  'ALREADY_IN_DESTINATION',
  'IMMUTABLE_SOURCE',
] as const

export const FailureSchema = z.object({
  ref: MediaRefSchema,
  reason: z.enum(FAILURE_REASONS),
})

export const BulkResultSchema = z.object({
  attempted: z.number().int().nonnegative(),
  affected: z.number().int().nonnegative(),
  succeeded: z.array(MediaRefSchema),
  failed: z.array(FailureSchema),
})

/** Max items (or exclusions) accepted in a single request — spec FR-021. */
export const BULK_BATCH_LIMIT = 500

export const SelectionSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('ids'),
    items: z.array(MediaRefSchema).min(1).max(BULK_BATCH_LIMIT),
  }),
  z.object({
    mode: z.literal('level'),
    scope: LevelScopeSchema,
    exclude: z.array(MediaRefSchema).max(BULK_BATCH_LIMIT).default([]),
  }),
])

export const BulkDeleteBodySchema = z.object({
  scope: LevelScopeSchema,
  selection: SelectionSchema,
})

export const ChangesSchema = z
  .object({
    categoryId: z.string().uuid().optional(),
    classificationId: z.string().uuid().nullable().optional(),
    isTopRated: z.boolean().optional(),
  })
  .strict()
  .refine((c) => Object.keys(c).length > 0, {
    message: 'At least one field must be changed',
  })

export const BulkUpdateBodySchema = z.object({
  scope: LevelScopeSchema,
  selection: SelectionSchema,
  changes: ChangesSchema,
})

export type MediaSource = z.infer<typeof MediaSourceSchema>
export type MediaRef = z.infer<typeof MediaRefSchema>
export type LevelScope = z.infer<typeof LevelScopeSchema>
export type MediaItem = z.infer<typeof MediaItemSchema>
export type GroupItem = z.infer<typeof GroupItemSchema>
export type LevelSummary = z.infer<typeof LevelSummarySchema>
export type ChildrenQuery = z.infer<typeof ChildrenQuerySchema>
export type ChildrenResponse = z.infer<typeof ChildrenResponseSchema>
export type FailureReason = (typeof FAILURE_REASONS)[number]
export type Failure = z.infer<typeof FailureSchema>
export type BulkResult = z.infer<typeof BulkResultSchema>
export type Selection = z.infer<typeof SelectionSchema>
export type BulkDeleteBody = z.infer<typeof BulkDeleteBodySchema>
export type Changes = z.infer<typeof ChangesSchema>
export type BulkUpdateBody = z.infer<typeof BulkUpdateBodySchema>
