import { z } from 'zod'

export const ClassificationParamsSchema = z.object({
  appId: z.string().uuid(),
  categoryId: z.string().uuid(),
})

export const ClassificationIdParamsSchema = z.object({
  appId: z.string().uuid(),
  categoryId: z.string().uuid(),
  classificationId: z.string().uuid(),
})

export const CreateClassificationSchema = z.object({
  name: z.string().min(1).max(200).trim(),
})

export const UpdateClassificationSchema = z
  .object({
    name: z.string().min(1).max(200).trim().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field is required' })

export type ClassificationParams = z.infer<typeof ClassificationParamsSchema>
export type ClassificationIdParams = z.infer<typeof ClassificationIdParamsSchema>
export type CreateClassificationBody = z.infer<typeof CreateClassificationSchema>
export type UpdateClassificationBody = z.infer<typeof UpdateClassificationSchema>
