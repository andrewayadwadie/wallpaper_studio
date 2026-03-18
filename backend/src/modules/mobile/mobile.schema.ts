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

export type AppIdParam = z.infer<typeof AppIdParamSchema>
export type CategoryContentParam = z.infer<typeof CategoryContentParamSchema>
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>
