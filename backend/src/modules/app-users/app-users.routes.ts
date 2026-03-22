import type { FastifyInstance } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { verifyAdmin } from '../../shared/middleware/verifyAdmin.js'
import { appUsersController } from './app-users.controller.js'

const guard = [verifyToken, verifyAdmin]

export async function appUsersRoutes(app: FastifyInstance) {
  app.get('/:appId/users', { preHandler: guard }, appUsersController.listAppUsers)
  app.get('/:appId/users/:userId', { preHandler: guard }, appUsersController.getAppUser)
  app.post('/:appId/users', { preHandler: guard }, appUsersController.createAppUser)
  app.patch('/:appId/users/:userId', { preHandler: guard }, appUsersController.updateAppUser)
  app.delete('/:appId/users/:userId', { preHandler: guard }, appUsersController.deleteAppUser)
}
