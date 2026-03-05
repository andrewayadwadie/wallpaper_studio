import { z } from 'zod'

export const LoginRequestSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
})

export const TokenResponseSchema = z.object({
  accessToken: z.string(),
  user: z.object({
    id: z.string().uuid(),
    email: z.string().email(),
    role: z.enum(['ADMIN']),
  }),
})

export const RefreshResponseSchema = z.object({
  accessToken: z.string(),
})

export type LoginRequest = z.infer<typeof LoginRequestSchema>
export type TokenResponse = z.infer<typeof TokenResponseSchema>
export type RefreshResponse = z.infer<typeof RefreshResponseSchema>
