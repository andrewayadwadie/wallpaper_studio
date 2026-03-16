import { z } from 'zod'

const profileFields = {
  about: z.string().optional(),
  privacyPolicy: z.string().optional(),
  termsOfUse: z.string().optional(),
  androidShareLink: z.string().url().optional().or(z.literal('')),
  iphoneShareLink: z.string().url().optional().or(z.literal('')),
  contactEmail: z.string().email().optional().or(z.literal('')),
}

export const CreateAppSchema = z.object({
  name: z.string().min(1).max(100).trim(),
  description: z.string().max(500).trim().optional(),
  platform: z.enum(['android', 'ios', 'both']),
  ...profileFields,
})

export const UpdateAppSchema = z
  .object({
    name: z.string().min(1).max(100).trim().optional(),
    description: z.string().max(500).trim().optional(),
    platform: z.enum(['android', 'ios', 'both']).optional(),
    ...profileFields,
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field is required' })

export const GetAppProfileParamsSchema = z.object({
  id: z.string().uuid(),
})

export type CreateAppBody = z.infer<typeof CreateAppSchema>
export type UpdateAppBody = z.infer<typeof UpdateAppSchema>
export type GetAppProfileParams = z.infer<typeof GetAppProfileParamsSchema>
