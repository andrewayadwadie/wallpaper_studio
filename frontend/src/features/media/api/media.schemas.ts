import { z } from 'zod'

/**
 * Mirrors backend/src/modules/media/media.schema.ts. Every response is parsed
 * with these, so a contract drift fails loudly at the boundary instead of
 * surfacing as an undefined deep inside a component.
 */

export const MediaSourceSchema = z.enum(['upload', 'unsplash'])

export const MediaRefSchema = z.object({
  source: MediaSourceSchema,
  id: z.string(),
})

export const MediaItemSchema = z.object({
  source: MediaSourceSchema,
  id: z.string(),
  imageUrl: z.string(),
  thumbUrl: z.string(),
  title: z.string().nullable(),
  isTopRated: z.boolean(),
  classificationId: z.string().nullable(),
  createdAt: z.string(),
})

export const GroupItemSchema = z.object({
  kind: z.enum(['classification', 'unassigned']),
  id: z.string().nullable(),
  name: z.string().nullable(),
  thumbnailUrl: z.string().nullable(),
  itemCount: z.number(),
})

export const LevelSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['IMAGES', 'VIDEOS', 'IMAGE_CLASSIFICATION']),
  classificationId: z.string().nullable(),
})

export const ChildrenResponseSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('MEDIA'),
    level: LevelSummarySchema,
    total: z.number(),
    items: z.array(MediaItemSchema),
    nextCursor: z.string().nullable(),
  }),
  z.object({
    kind: z.literal('GROUPS'),
    level: LevelSummarySchema,
    total: z.number(),
    items: z.array(GroupItemSchema),
    nextCursor: z.null(),
  }),
])

export const FailureSchema = z.object({
  ref: MediaRefSchema,
  reason: z.enum(['NOT_FOUND', 'WRONG_APP', 'ALREADY_IN_DESTINATION', 'IMMUTABLE_SOURCE']),
})

export const BulkResultSchema = z.object({
  attempted: z.number(),
  affected: z.number(),
  succeeded: z.array(MediaRefSchema),
  failed: z.array(FailureSchema),
})

export const LevelScopeSchema = z.object({
  appId: z.string(),
  categoryId: z.string(),
  classificationId: z.union([z.string(), z.literal('unassigned'), z.null()]),
})

export const BulkEditFormSchema = z
  .object({
    categoryId: z.string().optional(),
    classificationId: z.string().optional(),
    isTopRated: z.enum(['unchanged', 'true', 'false']).default('unchanged'),
  })
  .refine(
    (v) =>
      (v.categoryId !== undefined && v.categoryId !== '') ||
      (v.classificationId !== undefined && v.classificationId !== '') ||
      v.isTopRated !== 'unchanged',
    { message: 'noChanges' },
  )

/** Envelope shared by every endpoint in this project. */
export function envelopeOf<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    success: z.boolean(),
    data: dataSchema,
    message: z.string(),
  })
}

export const BULK_BATCH_LIMIT = 500

export type MediaSource = z.infer<typeof MediaSourceSchema>
export type MediaRef = z.infer<typeof MediaRefSchema>
export type MediaItem = z.infer<typeof MediaItemSchema>
export type GroupItem = z.infer<typeof GroupItemSchema>
export type LevelSummary = z.infer<typeof LevelSummarySchema>
export type ChildrenResponse = z.infer<typeof ChildrenResponseSchema>
export type BulkResult = z.infer<typeof BulkResultSchema>
export type Failure = z.infer<typeof FailureSchema>
export type FailureReason = Failure['reason']
export type LevelScope = z.infer<typeof LevelScopeSchema>
export type BulkEditForm = z.infer<typeof BulkEditFormSchema>

/** Stable key for Set membership and React keys — identity is (source, id). */
export function refKey(ref: MediaRef): string {
  return `${ref.source}:${ref.id}`
}

export function keyToRef(key: string): MediaRef {
  const separator = key.indexOf(':')
  return {
    source: key.slice(0, separator) as MediaSource,
    id: key.slice(separator + 1),
  }
}
