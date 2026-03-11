import { z } from 'zod'

export const CreateAppSchema = z.object({
  name: z.string().min(1).max(100).trim(),
  description: z.string().max(500).trim().optional(),
  platform: z.enum(['android', 'ios', 'both']),
})

export const UpdateAppSchema = z
  .object({
    name: z.string().min(1).max(100).trim().optional(),
    description: z.string().max(500).trim().optional(),
    platform: z.enum(['android', 'ios', 'both']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field is required' })

export type CreateAppBody = z.infer<typeof CreateAppSchema>
export type UpdateAppBody = z.infer<typeof UpdateAppSchema>
