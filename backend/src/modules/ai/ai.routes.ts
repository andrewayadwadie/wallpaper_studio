import type { FastifyInstance } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { aiController } from './ai.controller.js'

export async function aiRoutes(app: FastifyInstance) {
  app.post('/generate', { preHandler: [verifyToken] }, aiController.generateImage)
  app.post('/save-to-app', { preHandler: [verifyToken] }, aiController.saveToApp)
  app.get('/quota', { preHandler: [verifyToken] }, aiController.getQuota)
  app.get('/history', { preHandler: [verifyToken] }, aiController.getHistory)
  app.get('/styles', { preHandler: [verifyToken] }, aiController.getStyles)
  app.get('/sizes', { preHandler: [verifyToken] }, aiController.getSizes)
  app.get('/providers', { preHandler: [verifyToken] }, aiController.getProviders)

  // Reference image endpoints
  app.post('/reference-upload', { preHandler: [verifyToken] }, aiController.uploadReference)
  app.post('/reference-url', { preHandler: [verifyToken] }, aiController.submitReferenceUrl)
  app.get('/reference/:id/preview', { preHandler: [verifyToken] }, aiController.getReferencePreview)
}
