import { z } from 'zod'

export const CreateAppUserSchema = z.object({
  name: z.string().min(1).max(100).trim(),
  email: z.string().email().optional(),
  deviceId: z.string().min(1).max(255).trim(),
  userType: z.enum(['GUEST', 'PREMIUM']).optional().default('GUEST'),
})

export const UpdateAppUserSchema = z.object({
  name: z.string().min(1).max(100).trim().optional(),
  email: z.string().email().optional(),
  userType: z.enum(['GUEST', 'PREMIUM']).optional(),
})

export const ListAppUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().optional(),
  type: z.enum(['GUEST', 'PREMIUM']).optional(),
})

export const AppIdParamSchema = z.object({
  appId: z.string().uuid(),
})

export const UserIdParamSchema = z.object({
  appId: z.string().uuid(),
  userId: z.string().uuid(),
})

export type CreateAppUserBody = z.infer<typeof CreateAppUserSchema>
export type UpdateAppUserBody = z.infer<typeof UpdateAppUserSchema>
export type ListAppUsersQuery = z.infer<typeof ListAppUsersQuerySchema>
export type AppIdParam = z.infer<typeof AppIdParamSchema>
export type UserIdParam = z.infer<typeof UserIdParamSchema>
