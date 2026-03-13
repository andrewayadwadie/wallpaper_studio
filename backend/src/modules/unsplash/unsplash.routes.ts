import type { FastifyInstance } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { unsplashController } from './unsplash.controller.js'

export async function unsplashRoutes(app: FastifyInstance) {
  app.get('/categories', { preHandler: [verifyToken] }, unsplashController.getCategories)
  app.get('/photos', { preHandler: [verifyToken] }, unsplashController.getPhotosByTopic)
  app.get('/search', { preHandler: [verifyToken] }, unsplashController.searchPhotos)
  app.get('/photo/:id', { preHandler: [verifyToken] }, unsplashController.getPhoto)
  app.post('/download/:id', { preHandler: [verifyToken] }, unsplashController.triggerDownload)
}
