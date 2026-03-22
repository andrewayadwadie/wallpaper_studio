import { z } from 'zod'

export const AppIdParamSchema = z.object({
  appId: z.string().uuid(),
})

export const CategoryContentParamSchema = z.object({
  appId: z.string().uuid(),
  categoryId: z.string().uuid(),
})

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  classificationId: z.string().uuid().optional(),
})

export const RegisterUserSchema = z.object({
  deviceId: z.string().min(1).max(255).trim(),
  name: z.string().min(1).max(100).trim().optional(),
  email: z.string().email().optional(),
})

export const AppIdForRegisterSchema = z.object({
  appId: z.string().uuid(),
})

export type AppIdParam = z.infer<typeof AppIdParamSchema>
export type CategoryContentParam = z.infer<typeof CategoryContentParamSchema>
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>
export type RegisterUserBody = z.infer<typeof RegisterUserSchema>
export type AppIdForRegisterParam = z.infer<typeof AppIdForRegisterSchema>
