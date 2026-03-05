import type { FastifyInstance } from 'fastify'
import { healthCheck } from './health.controller.js'

export async function healthRoutes(app: FastifyInstance) {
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
