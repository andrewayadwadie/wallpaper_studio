import { z } from 'zod'

const passwordSchema = z.string()
  .min(12, 'Password must be at least 12 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character')

export const LoginRequestSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
})

export const RegisterAdminSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address').toLowerCase(),
  password: passwordSchema,
})

export const UpdateCredentialsSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
  password: passwordSchema.optional(),
}).refine(data => data.email !== undefined || data.password !== undefined, {
  message: 'At least one field (email or password) must be provided',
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
export type RegisterAdminInput = z.infer<typeof RegisterAdminSchema>
export type UpdateCredentialsInput = z.infer<typeof UpdateCredentialsSchema>
export type TokenResponse = z.infer<typeof TokenResponseSchema>
export type RefreshResponse = z.infer<typeof RefreshResponseSchema>
