import { z } from 'zod'

export const PhotosByTopicSchema = z.object({
  category: z.string().min(1, 'Category required'),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(30).default(20),
})

export const SearchPhotosSchema = z.object({
  query: z.string().min(1, 'Query required').max(200),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(30).default(20),
})

export const TriggerDownloadSchema = z.object({
  downloadLocation: z.string().url('Must be a valid URL'),
})

export type PhotosByTopicQuery = z.infer<typeof PhotosByTopicSchema>
export type SearchPhotosQuery = z.infer<typeof SearchPhotosSchema>
export type TriggerDownloadBody = z.infer<typeof TriggerDownloadSchema>
