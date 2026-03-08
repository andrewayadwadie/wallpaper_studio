import type { FastifyInstance } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { appsController } from './apps.controller.js'

export async function appsRoutes(app: FastifyInstance) {
  app.get('/', { preHandler: [verifyToken] }, appsController.getApps)
}
