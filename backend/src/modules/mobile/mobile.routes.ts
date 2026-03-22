import type { FastifyInstance } from 'fastify'
import { mobileController } from './mobile.controller.js'
import { resolveUserToken } from '../../shared/middleware/resolveUserToken.js'

export async function mobileRoutes(app: FastifyInstance) {
  app.addHook('onRequest', resolveUserToken)

  // All mobile endpoints are public (no auth middleware)

  // GET /api/v1/mobile/apps — list all apps with their category IDs and types
  app.get('/apps', mobileController.listApps)

  // GET /api/v1/mobile/apps/:appId — full app data with categories
  app.get('/apps/:appId', mobileController.getApp)

  // GET /api/v1/mobile/apps/:appId/categories/:categoryId/content — paginated content
  app.get('/apps/:appId/categories/:categoryId/content', mobileController.getCategoryContent)

  // GET /api/v1/mobile/apps/:appId/categories/:categoryId/classifications — list classifications
  app.get('/apps/:appId/categories/:categoryId/classifications', mobileController.getClassifications)

  // POST /api/v1/mobile/apps/:appId/users/register — register/renew user token
  app.post('/apps/:appId/users/register', mobileController.registerUser)

  // GET /api/v1/mobile/users/me — check user status
  app.get('/users/me', mobileController.checkUserStatus)
}
