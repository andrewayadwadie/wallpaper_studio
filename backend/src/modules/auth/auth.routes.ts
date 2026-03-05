import type { FastifyInstance } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { createAuthController } from './auth.controller.js'

export async function authRoutes(app: FastifyInstance) {
  const ctrl = createAuthController(app)

  app.post('/login', ctrl.login)
  app.post('/refresh', ctrl.refresh)
  app.post('/logout', { preHandler: verifyToken }, ctrl.logout)
}
