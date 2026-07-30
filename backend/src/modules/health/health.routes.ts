import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { verifyAdmin } from '../../shared/middleware/verifyAdmin.js'
import { countDeletionsByStatus } from '../media/media.repository.js'
import { healthCheck } from './health.controller.js'

export async function healthRoutes(app: FastifyInstance) {
  /**
   * Counted signal for unreclaimed files, so a growing backlog is detectable
   * without reading logs (spec FR-038, SC-013). Admin-only: it exposes internal
   * queue state.
   */
  app.get(
    '/health/queues',
    { preHandler: [verifyToken, verifyAdmin] },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const fileDeletion = await countDeletionsByStatus()
      return reply.status(200).send({
        success: true,
        data: { fileDeletion },
        message: 'OK',
      })
    },
  )

  app.get(
    '/health/live',
    { config: { rateLimit: false } },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      return reply.status(200).send({
        success: true,
        data: { status: 'alive' },
        message: 'Alive',
      })
    },
  )

  app.get(
    '/health',
    {
      config: { rateLimit: false },
      schema: {
        response: {
          200: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              data: {
                type: 'object',
                properties: {
                  status: { type: 'string' },
                  timestamp: { type: 'string' },
                  uptime: { type: 'number' },
                  services: {
                    type: 'object',
                    properties: {
                      database: { type: 'string' },
                      redis: { type: 'string' },
                    },
                  },
                },
              },
              message: { type: 'string' },
            },
          },
        },
      },
    },
    healthCheck,
  )
}
