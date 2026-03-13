import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import os from 'os'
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
const REFERENCE_TTL_MS = 60 * 60 * 1000 // 1 hour

const geminiProvider = new GeminiProvider()
const nanoBananaProvider = new NanaBananaProvider()

// In-memory store for reference image metadata
const referenceStore = new Map<string, {
  type: 'file' | 'url'
  filePath?: string
  url?: string
  mimeType: string
  size: number | null
  createdAt: number
}>()

// Cleanup expired references periodically
setInterval(() => {
  const now = Date.now()
  for (const [id, ref] of referenceStore) {
    if (now - ref.createdAt > REFERENCE_TTL_MS) {
      if (ref.filePath) {
        fs.unlink(ref.filePath, () => {})
      }
      referenceStore.delete(id)
    }
  }
}, 5 * 60 * 1000) // Check every 5 minutes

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

  // --- Reference Image Methods ---

  async storeReferenceFile(fileBuffer: Buffer, mimeType: string, fileSize: number): Promise<{
    referenceId: string
    previewUrl: string
    mimeType: string
    size: number
  }> {
    const referenceId = crypto.randomUUID()
    const ext = mimeType === 'image/png' ? '.png' : mimeType === 'image/webp' ? '.webp' : '.jpg'
    const filePath = path.join(os.tmpdir(), `ref-${referenceId}${ext}`)

    await fs.promises.writeFile(filePath, fileBuffer)

    referenceStore.set(referenceId, {
      type: 'file',
      filePath,
      mimeType,
      size: fileSize,
      createdAt: Date.now(),
    })

    logger.info({ msg: 'Reference image stored', referenceId, mimeType, size: fileSize })

    return {
      referenceId,
      previewUrl: `/api/v1/ai/reference/${referenceId}/preview`,
      mimeType,
      size: fileSize,
    }
  },

  async storeReferenceUrl(url: string): Promise<{
    referenceId: string
    previewUrl: string
    mimeType: string
    size: null
  }> {
    const referenceId = crypto.randomUUID()

    referenceStore.set(referenceId, {
      type: 'url',
      url,
      mimeType: 'image/jpeg', // Will be determined at fetch time
      size: null,
      createdAt: Date.now(),
    })

    logger.info({ msg: 'Reference URL stored', referenceId, url })

    return {
      referenceId,
      previewUrl: url,
      mimeType: 'image/jpeg',
      size: null,
    }
  },

  async getReferenceData(referenceId: string): Promise<{ buffer: Buffer; mimeType: string } | null> {
    const ref = referenceStore.get(referenceId)
    if (!ref) return null

    if (ref.type === 'file' && ref.filePath) {
      try {
        const buffer = await fs.promises.readFile(ref.filePath)
        return { buffer, mimeType: ref.mimeType }
      } catch {
        return null
      }
    }

    if (ref.type === 'url' && ref.url) {
      try {
        const response = await fetch(ref.url)
        if (!response.ok) return null
        const arrayBuf = await response.arrayBuffer()
        const contentType = response.headers.get('content-type') ?? 'image/jpeg'
        return { buffer: Buffer.from(arrayBuf), mimeType: contentType }
      } catch {
        return null
      }
    }

    return null
  },

  getReferencePreviewPath(referenceId: string): string | null {
    const ref = referenceStore.get(referenceId)
    if (!ref || ref.type !== 'file' || !ref.filePath) return null
    return ref.filePath
  },

  getReferenceMimeType(referenceId: string): string | null {
    const ref = referenceStore.get(referenceId)
    return ref?.mimeType ?? null
  },

  cleanupReference(referenceId: string) {
    const ref = referenceStore.get(referenceId)
    if (ref?.filePath) {
      fs.unlink(ref.filePath, () => {})
    }
    referenceStore.delete(referenceId)
  },

  // --- Generation ---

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
      await redis.expireat(quotaKey, await getMidnightUnixTimestamp())
    }
    if (count > DAILY_LIMIT) {
      await redis.decr(quotaKey)
      const midnight = new Date()
      midnight.setHours(24, 0, 0, 0)
      throw new AppError(
        `Daily generation limit of ${DAILY_LIMIT} images reached. Resets at midnight.`,
        429,
        'QUOTA_EXCEEDED',
      )
    }

    // 3. Reference image description (if provided)
    let finalPrompt = dto.prompt
    if (dto.referenceId) {
      try {
        const refData = await this.getReferenceData(dto.referenceId)
        if (refData) {
          const description = await geminiProvider.describeImage(refData.buffer, refData.mimeType)
          if (description) {
            const influenceType = dto.influenceType ?? 'all'
            const strength = dto.strength ?? 'medium'
            const filtered = filterDescription(description, influenceType)
            const weighted = applyStrengthWeighting(filtered, strength)
            finalPrompt = `${weighted}. ${finalPrompt}`
            logger.info({ msg: 'Reference description merged', referenceId: dto.referenceId, influenceType, strength })
          }
        }
      } catch (err) {
        // Graceful degradation: proceed without reference
        logger.warn({ msg: 'Reference image processing failed, proceeding without', error: err instanceof Error ? err.message : String(err) })
      } finally {
        // Cleanup reference after generation
        this.cleanupReference(dto.referenceId)
      }
    }

    // 4. Select provider
    const provider = dto.provider === 'gemini' ? geminiProvider : nanoBananaProvider
    const aspectRatio = getAspectRatio(dto.size as Parameters<typeof getAspectRatio>[0])

    // 5. Generate image
    let base64Image: string
    let mimeType: string
    try {
      const result = await provider.generate({ prompt: finalPrompt, aspectRatio, style: dto.style })
      base64Image = result.base64Image
      mimeType = result.mimeType
    } catch (err) {
      await redis.decr(quotaKey)
      throw err
    }

    // 6. Upload to Cloudinary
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
      await redis.decr(quotaKey)
      const message = err instanceof Error ? err.message : String(err)
      logger.error({ msg: 'Cloudinary upload failed', error: message, userId })
      throw new AppError('Image upload failed. Please try again.', 502, 'UPLOAD_FAILED')
    }

    // 7. Persist to DB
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

    // 8. Cache the result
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

/** Filter description by influence type */
function filterDescription(description: string, influenceType: string): string {
  if (influenceType === 'all') return description

  // Parse description into sections and extract relevant parts
  const lower = description.toLowerCase()
  const sentences = description.split(/[.!?]+/).filter(Boolean)

  const colorKeywords = ['color', 'hue', 'tone', 'palette', 'warm', 'cool', 'vibrant', 'muted', 'saturated', 'shade']
  const compositionKeywords = ['composition', 'layout', 'framing', 'perspective', 'depth', 'foreground', 'background', 'symmetr', 'balance']
  const styleKeywords = ['style', 'artistic', 'technique', 'texture', 'brush', 'render', 'aesthetic', 'mood', 'atmosphere']

  const keywords =
    influenceType === 'colorPalette' ? colorKeywords :
    influenceType === 'composition' ? compositionKeywords :
    styleKeywords

  const filtered = sentences.filter((s) =>
    keywords.some((k) => s.toLowerCase().includes(k))
  )

  return filtered.length > 0 ? filtered.join('. ') + '.' : description
}

/** Apply strength weighting to description */
function applyStrengthWeighting(description: string, strength: string): string {
  const sentences = description.split(/[.!?]+/).filter(Boolean)

  switch (strength) {
    case 'low':
      // Only first sentence / brief summary
      return `Reference hint: ${sentences.slice(0, 1).join('. ')}.`
    case 'high':
      // Full description with emphasis
      return `Strong reference influence: ${description}`
    case 'medium':
    default:
      // Moderate — first 2-3 sentences
      return `Reference influence: ${sentences.slice(0, 3).join('. ')}.`
  }
}
