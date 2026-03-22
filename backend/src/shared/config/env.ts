import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid URL'),
  REDIS_URL: z.string().url('REDIS_URL must be a valid URL'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  CORS_ALLOWED_ORIGINS: z.string().min(1, 'CORS_ALLOWED_ORIGINS must not be empty'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(14).default(10),
  // AI / Image generation (optional at startup; validated at use-time in AI service)
  GEMINI_API_KEY: z.string().default(''),
  NANO_BANANA_API_KEY: z.string().default(''),
  NANO_BANANA_API_URL: z.string().default(''),
  // Unsplash image browser
  UNSPLASH_ACCESS_KEY: z.string().default(''),
  // Cloudflare R2 Object Storage
  R2_ACCOUNT_ID: z.string().default(''),
  R2_ACCESS_KEY_ID: z.string().default(''),
  R2_SECRET_ACCESS_KEY: z.string().default(''),
  R2_BUCKET_NAME: z.string().default(''),
  R2_PUBLIC_URL: z.string().default(''),
  // Storage provider for device uploads
  STORAGE_PROVIDER: z.enum(['r2', 'local']).default('r2'),
  UPLOAD_DIR: z.string().default('./uploads'),
})

const _parsed = envSchema.safeParse(process.env)

if (!_parsed.success) {
  const issues = _parsed.error.issues
    .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    .join('\n')
  throw new Error(`Environment validation failed:\n${issues}`)
}

export const env = _parsed.data
