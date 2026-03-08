import type { FastifyInstance } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { contentController } from './content.controller.js'

export async function contentRoutes(app: FastifyInstance) {
  app.post('/images', { preHandler: [verifyToken] }, contentController.assignImage)
}
