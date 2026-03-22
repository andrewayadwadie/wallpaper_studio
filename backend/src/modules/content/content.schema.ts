import { z } from 'zod'

export const AssignImageSchema = z.object({
  unsplashId: z.string().min(1).max(50),
  imageUrl: z.string().url(),
  thumbUrl: z.string().url(),
  photographerName: z.string().min(1).max(200),
  photographerUrl: z.string().url(),
  description: z.string().max(1000).optional(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  categoryId: z.string().uuid(),
  isTopRated: z.boolean().default(false),
})

export type AssignImageBody = z.infer<typeof AssignImageSchema>

export const UploadImageSchema = z.object({
  categoryId: z.string().uuid(),
  isTopRated: z.preprocess((v) => v === 'true' || v === true, z.boolean()).default(false),
  mediaType: z.enum(['image', 'video']).default('image'),
  classificationId: z.string().uuid().optional(),
})

export type UploadImageBody = z.infer<typeof UploadImageSchema>

export const UpdateImageSchema = z
  .object({
    isTopRated: z.boolean().optional(),
    categoryId: z.string().uuid().optional(),
  })
  .refine((data) => data.isTopRated !== undefined || data.categoryId !== undefined, {
    message: 'At least one field (isTopRated or categoryId) is required',
  })

export type UpdateImageBody = z.infer<typeof UpdateImageSchema>
