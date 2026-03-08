import { z } from 'zod'

export const GenerateRequestSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required').max(500, 'Prompt must be 500 characters or fewer'),
  style: z.enum(['cinematic', 'anime', 'abstract', 'nature', 'cosmic', 'dark', 'neon', 'watercolor', 'urban', 'minimal', 'pastel', 'cyberpunk']),
  size: z.enum(['1080x1920', '1080x1080', '1920x1080', '2160x3840']),
  provider: z.enum(['gemini', 'nanoBanana']),
  category: z.preprocess((val) => (val === '' ? undefined : val), z.string().uuid().optional()),
})

export type GenerateRequest = z.infer<typeof GenerateRequestSchema>

export const HistoryQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
})

export type HistoryQuery = z.infer<typeof HistoryQuerySchema>
