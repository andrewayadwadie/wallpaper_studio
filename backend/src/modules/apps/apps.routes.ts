import type { FastifyInstance } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { verifyAdmin } from '../../shared/middleware/verifyAdmin.js'
import { appsController } from './apps.controller.js'
import { categoriesController } from './categories.controller.js'
import { classificationsController } from './classifications.controller.js'

const guard = [verifyToken, verifyAdmin]

export async function appsRoutes(app: FastifyInstance) {
  // ─── Apps CRUD ───────────────────────────────────────────────────────────────
  app.get('/', { preHandler: guard }, appsController.listApps)
  app.post('/', { preHandler: guard }, appsController.createApp)
  app.get('/:id', { preHandler: guard }, appsController.getApp)
  app.patch('/:id', { preHandler: guard }, appsController.updateApp)
  app.delete('/:id', { preHandler: guard }, appsController.deleteApp)

  // ─── Categories CRUD ─────────────────────────────────────────────────────────
  app.get('/:appId/categories', { preHandler: guard }, categoriesController.listCategories)
  app.post('/:appId/categories', { preHandler: guard }, categoriesController.createCategory)
  app.patch('/:appId/categories/:categoryId', { preHandler: guard }, categoriesController.updateCategory)
  app.delete('/:appId/categories/:categoryId', { preHandler: guard }, categoriesController.deleteCategory)

  // ─── Images list ─────────────────────────────────────────────────────────────
  app.get('/:appId/categories/:categoryId/images', { preHandler: guard }, categoriesController.getImages)

  // ─── Classifications CRUD ────────────────────────────────────────────────────
  app.get('/:appId/categories/:categoryId/classifications', { preHandler: guard }, classificationsController.listClassifications)
  app.post('/:appId/categories/:categoryId/classifications', { preHandler: guard }, classificationsController.createClassification)
  app.patch('/:appId/categories/:categoryId/classifications/:classificationId', { preHandler: guard }, classificationsController.updateClassification)
  app.delete('/:appId/categories/:categoryId/classifications/:classificationId', { preHandler: guard }, classificationsController.deleteClassification)

  // ─── Public App Profile (no auth) ──────────────────────────────────────────
  app.get('/:id/profile', appsController.getAppProfile)
}
