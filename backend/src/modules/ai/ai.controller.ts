import fs from 'fs'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { AppError } from '../../shared/errors/AppError.js'
import { aiService } from './ai.service.js'
import { aiRepository } from './ai.repository.js'
import {
  GenerateRequestSchema,
  HistoryQuerySchema,
  ReferenceUrlSchema,
  SaveToAppSchema,
  REFERENCE_MAX_SIZE,
  REFERENCE_ALLOWED_MIMES,
} from './ai.schema.js'
import { STYLES, SIZES, PROVIDERS } from './ai.config.js'

export const aiController = {
  async generateImage(request: FastifyRequest, reply: FastifyReply) {
    const parsed = GenerateRequestSchema.safeParse(request.body)
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
      request.log.warn({ body: request.body, issues }, 'AI generate validation failed')
      return reply.status(422).send({
        success: false,
        data: { errors: issues },
        message: 'Validation failed',
      })
    }

    const userId = request.user.sub
    const result = await aiService.generateImage(userId, parsed.data)
    return reply.status(200).send({
      success: true,
      data: result,
      message: result.cached ? 'Image retrieved from cache' : 'Image generated successfully',
    })
  },

  async getQuota(request: FastifyRequest, reply: FastifyReply) {
    const userId = request.user.sub
    const quota = await aiService.getQuota(userId)
    return reply.status(200).send({
      success: true,
      data: quota,
      message: 'Quota retrieved',
    })
  },

  async getHistory(request: FastifyRequest, reply: FastifyReply) {
    const parsed = HistoryQuerySchema.safeParse(request.query)
    if (!parsed.success) {
      return reply.status(422).send({
        success: false,
        data: null,
        message: 'Invalid query parameters',
      })
    }

    const userId = request.user.sub
    const { page, limit } = parsed.data
    const result = await aiService.getHistory(userId, page, limit)
    return reply.status(200).send({
      success: true,
      data: result,
      message: 'History retrieved',
    })
  },

  async getStyles(_request: FastifyRequest, reply: FastifyReply) {
    return reply.status(200).send({
      success: true,
      data: STYLES,
      message: 'Styles retrieved',
    })
  },

  async getSizes(_request: FastifyRequest, reply: FastifyReply) {
    return reply.status(200).send({
      success: true,
      data: SIZES,
      message: 'Sizes retrieved',
    })
  },

  async getProviders(_request: FastifyRequest, reply: FastifyReply) {
    return reply.status(200).send({
      success: true,
      data: PROVIDERS,
      message: 'Providers retrieved',
    })
  },

  // --- Reference Image Handlers ---

  async uploadReference(request: FastifyRequest, reply: FastifyReply) {
    const file = await request.file()
    if (!file) {
      return reply.status(400).send({
        success: false,
        data: null,
        message: 'No file provided',
      })
    }

    // Validate MIME type
    if (!REFERENCE_ALLOWED_MIMES.includes(file.mimetype as typeof REFERENCE_ALLOWED_MIMES[number])) {
      return reply.status(400).send({
        success: false,
        data: null,
        message: `Invalid file type. Allowed: ${REFERENCE_ALLOWED_MIMES.join(', ')}`,
      })
    }

    // Read file buffer
    const chunks: Buffer[] = []
    for await (const chunk of file.file) {
      chunks.push(chunk)
    }
    const buffer = Buffer.concat(chunks)

    // Validate file size
    if (buffer.length > REFERENCE_MAX_SIZE) {
      return reply.status(413).send({
        success: false,
        data: null,
        message: `File too large. Maximum size: ${REFERENCE_MAX_SIZE / (1024 * 1024)} MB`,
      })
    }

    const result = await aiService.storeReferenceFile(buffer, file.mimetype, buffer.length)

    return reply.status(200).send({
      success: true,
      data: result,
      message: 'Reference image uploaded',
    })
  },

  async submitReferenceUrl(request: FastifyRequest, reply: FastifyReply) {
    const parsed = ReferenceUrlSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        data: null,
        message: 'Invalid URL',
      })
    }

    const result = await aiService.storeReferenceUrl(parsed.data.url)

    return reply.status(200).send({
      success: true,
      data: result,
      message: 'Reference URL accepted',
    })
  },

  async saveToApp(request: FastifyRequest, reply: FastifyReply) {
    const parsed = SaveToAppSchema.safeParse(request.body)
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
      return reply.status(422).send({ success: false, data: { errors: issues }, message: 'Validation failed' })
    }

    const userId = request.user.sub
    const { generatedImageId, categoryId, isTopRated } = parsed.data

    const assignment = await aiRepository.saveToApp(generatedImageId, userId, categoryId, isTopRated)
    if (!assignment) {
      return reply.status(404).send({ success: false, data: null, message: 'Generated image not found' })
    }
    if (assignment === 'DUPLICATE') {
      // Image is already in this category — desired state achieved, treat as success
      return reply.status(200).send({ success: true, data: null, message: 'Image already assigned to this category' })
    }

    return reply.status(201).send({
      success: true,
      data: { id: assignment.id, categoryId: assignment.categoryId },
      message: 'Image saved to app successfully',
    })
  },

  async getReferencePreview(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string }

    const filePath = aiService.getReferencePreviewPath(id)
    if (!filePath) {
      return reply.status(404).send({
        success: false,
        data: null,
        message: 'Reference not found',
      })
    }

    const mimeType = aiService.getReferenceMimeType(id) ?? 'image/jpeg'
    const stream = fs.createReadStream(filePath)
    return reply.type(mimeType).send(stream)
  },
}
