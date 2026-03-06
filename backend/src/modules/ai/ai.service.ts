import crypto from 'crypto'
import { Provider } from '@prisma/client'
import { redis } from '../../shared/lib/redis.js'
import { cloudinary } from '../../shared/lib/cloudinary.js'
import { AppError } from '../../shared/errors/AppError.js'
import { env } from '../../shared/config/env.js'
import { logger } from '../../shared/utils/logger.js'
import { aiRepository } from './ai.repository.js'
import { GeminiProvider } from './providers/gemini.provider.js'
import { NanaBananaProvider } from './providers/nanoBanana.provider.js'
import { getAspectRatio } from './ai.config.js'
import type { GenerateRequest } from './ai.schema.js'

const DAILY_LIMIT = 50
const WARN_THRESHOLD = 40
const CACHE_TTL = 300 // 5 minutes in seconds

const geminiProvider = new GeminiProvider()
const nanoBananaProvider = new NanaBananaProvider()

function buildCacheKey(req: GenerateRequest): string {
  const hash = crypto
    .createHash('sha256')
    .update(`${req.prompt}|${req.style}|${req.size}|${req.provider}`)
    .digest('hex')
  return `ai:cache:${hash}`
}

function buildQuotaKey(userId: string): string {
  const date = new Date().toISOString().slice(0, 10) // YYYY-MM-DD
  return `quota:generate:${userId}:${date}`
}

async function getMidnightUnixTimestamp(): Promise<number> {
  const midnight = new Date()
  midnight.setHours(24, 0, 0, 0)
  return Math.floor(midnight.getTime() / 1000)
}

export const aiService = {
  async getQuota(userId: string) {
    const key = buildQuotaKey(userId)
    const used = parseInt((await redis.get(key)) ?? '0', 10)
    const remaining = Math.max(0, DAILY_LIMIT - used)
    const midnight = new Date()
    midnight.setHours(24, 0, 0, 0)
    return {
      used,
      limit: DAILY_LIMIT,
      remaining,
      resetsAt: midnight.toISOString(),
      warning: used >= WARN_THRESHOLD,
    }
  },

  async generateImage(userId: string, dto: GenerateRequest) {
    // 1. Check Redis cache for duplicate request
    const cacheKey = buildCacheKey(dto)
    const cached = await redis.get(cacheKey)
    if (cached) {
      const parsed = JSON.parse(cached) as { id: string; cloudinaryUrl: string }
      logger.info({ msg: 'AI cache hit', userId, cacheKey })
      return { ...parsed, cached: true, prompt: dto.prompt, style: dto.style, size: dto.size, provider: dto.provider }
    }

    // 2. Quota check and increment
    const quotaKey = buildQuotaKey(userId)
    const count = await redis.incr(quotaKey)
    if (count === 1) {
      // Set expiry to midnight on first increment
      await redis.expireat(quotaKey, await getMidnightUnixTimestamp())
    }
    if (count > DAILY_LIMIT) {
      await redis.decr(quotaKey) // Roll back
      const midnight = new Date()
      midnight.setHours(24, 0, 0, 0)
      throw new AppError(
        `Daily generation limit of ${DAILY_LIMIT} images reached. Resets at midnight.`,
        429,
        'QUOTA_EXCEEDED',
      )
    }

    // 3. Select provider
    const provider = dto.provider === 'gemini' ? geminiProvider : nanoBananaProvider
    const aspectRatio = getAspectRatio(dto.size as Parameters<typeof getAspectRatio>[0])

    // 4. Generate image
    let base64Image: string
    let mimeType: string
    try {
      const result = await provider.generate({ prompt: dto.prompt, aspectRatio, style: dto.style })
      base64Image = result.base64Image
      mimeType = result.mimeType
    } catch (err) {
      // Roll back quota on generation failure
      await redis.decr(quotaKey)
      throw err
    }

    // 5. Upload to Cloudinary
    let cloudinaryUrl: string
    let cloudinaryId: string
    try {
      const uploadResult = await cloudinary.uploader.upload(
        `data:${mimeType};base64,${base64Image}`,
        {
          folder: 'wallpaper-studio/generated',
          ...(env.CLOUDINARY_UPLOAD_PRESET ? { upload_preset: env.CLOUDINARY_UPLOAD_PRESET } : {}),
          resource_type: 'image',
        },
      )
      cloudinaryUrl = uploadResult.secure_url
      cloudinaryId = uploadResult.public_id
    } catch (err: unknown) {
      // Roll back quota on upload failure
      await redis.decr(quotaKey)
      const message = err instanceof Error ? err.message : String(err)
      logger.error({ msg: 'Cloudinary upload failed', error: message, userId })
      throw new AppError('Image upload failed. Please try again.', 502, 'UPLOAD_FAILED')
    }

    // 6. Persist to DB
    const prismaProvider = dto.provider === 'gemini' ? Provider.GEMINI : Provider.NANO_BANANA
    const record = await aiRepository.create({
      userId,
      prompt: dto.prompt,
      style: dto.style,
      size: dto.size,
      provider: prismaProvider,
      cloudinaryUrl,
      cloudinaryId,
      aspectRatio,
    })

    logger.info({ msg: 'AI image generated', userId, provider: dto.provider, recordId: record.id })

    // 7. Cache the result
    const cacheValue = JSON.stringify({ id: record.id, cloudinaryUrl })
    await redis.setex(cacheKey, CACHE_TTL, cacheValue)

    return {
      id: record.id,
      cloudinaryUrl: record.cloudinaryUrl,
      prompt: record.prompt,
      style: record.style,
      size: record.size,
      provider: dto.provider,
      createdAt: record.createdAt.toISOString(),
      cached: false,
    }
  },

  async getHistory(userId: string, page: number, limit: number) {
    const { items, total } = await aiRepository.findByUserId(userId, page, limit)
    return {
      items: items.map((img) => ({
        id: img.id,
        cloudinaryUrl: img.cloudinaryUrl,
        prompt: img.prompt,
        style: img.style,
        size: img.size,
        provider: img.provider === Provider.GEMINI ? 'gemini' : 'nanoBanana',
        createdAt: img.createdAt.toISOString(),
      })),
      total,
      page,
      limit,
    }
  },
}
