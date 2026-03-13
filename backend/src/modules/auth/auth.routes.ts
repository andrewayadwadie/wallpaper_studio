import type { FastifyInstance } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { verifyAdmin } from '../../shared/middleware/verifyAdmin.js'
import { createAuthController } from './auth.controller.js'

export async function authRoutes(app: FastifyInstance) {
  const ctrl = createAuthController(app)

  app.post('/login', ctrl.login)
  app.post('/refresh', ctrl.refresh)
  app.post('/logout', { preHandler: verifyToken }, ctrl.logout)
  app.post('/register', { preHandler: [verifyToken, verifyAdmin] }, ctrl.register)
  app.patch('/me', { preHandler: verifyToken }, ctrl.updateCredentials)
  app.delete('/users/:userId', { preHandler: [verifyToken, verifyAdmin] }, ctrl.deleteUser)
}
