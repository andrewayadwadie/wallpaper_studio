import { z } from 'zod'

export const GenerateRequestSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required').max(500, 'Prompt must be 500 characters or fewer'),
  style: z.enum([
    // Original styles
    'cinematic', 'anime', 'abstract', 'nature', 'cosmic', 'dark',
    'neon', 'watercolor', 'urban', 'minimal', 'pastel', 'cyberpunk',
    // Cultural & Historical
    'islamic-geometric', 'japanese-ukiyo-e', 'ancient-egypt', 'bauhaus', 'mandala',
    // Artistic & Historical
    'art-nouveau', 'expressionism', 'surrealism', 'renaissance', 'risograph',
    // Scientific & Technical
    'biopunk', 'wireframe', 'astrophotography', 'quantum', 'glitch-art',
    // Specialized Nature
    'dark-forest', 'oceanpunk', 'primordial-earth', 'wabi-sabi',
    // Modern & Innovative
    'glassmorphism', 'liquid-chrome', 'lofi', 'tarot', 'vaporwave',
  ]),
  size: z.enum(['1080x1920', '1080x1080', '1920x1080', '2160x3840']),
  provider: z.enum(['gemini', 'nanoBanana']),
  category: z.preprocess((val) => (val === '' ? undefined : val), z.string().uuid().optional()),
  // Reference image fields
  referenceId: z.string().uuid().optional(),
  influenceType: z.enum(['colorPalette', 'composition', 'style', 'all']).optional(),
  strength: z.enum(['low', 'medium', 'high']).optional(),
})

export type GenerateRequest = z.infer<typeof GenerateRequestSchema>

export const HistoryQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
})

export type HistoryQuery = z.infer<typeof HistoryQuerySchema>

export const ReferenceUrlSchema = z.object({
  url: z.string().url('Invalid URL'),
})

export type ReferenceUrlRequest = z.infer<typeof ReferenceUrlSchema>

export const SaveToAppSchema = z.object({
  generatedImageId: z.string().uuid(),
  categoryId: z.string().uuid(),
  isTopRated: z.boolean().default(false),
})

export type SaveToAppRequest = z.infer<typeof SaveToAppSchema>

// Multipart validation constants (used in controller)
export const REFERENCE_MAX_SIZE = 5 * 1024 * 1024 // 5 MB
export const REFERENCE_ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const
