import { z } from 'zod'

export const CreateCategorySchema = z.object({
  name: z.string().min(1).max(100).trim(),
  displayOrder: z.number().int().min(0),
})

export const UpdateCategorySchema = z
  .object({
    name: z.string().min(1).max(100).trim().optional(),
    displayOrder: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field is required' })

export type CreateCategoryBody = z.infer<typeof CreateCategorySchema>
export type UpdateCategoryBody = z.infer<typeof UpdateCategorySchema>
