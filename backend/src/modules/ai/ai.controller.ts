import type { FastifyReply, FastifyRequest } from 'fastify'
import { AppError } from '../../shared/errors/AppError.js'
import { aiService } from './ai.service.js'
import { aiRepository } from './ai.repository.js'
import { GenerateRequestSchema, HistoryQuerySchema } from './ai.schema.js'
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
}
