import type { FastifyInstance } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { verifyAdmin } from '../../shared/middleware/verifyAdmin.js'
import { contentController } from './content.controller.js'

const guard = [verifyToken, verifyAdmin]

export async function contentRoutes(app: FastifyInstance) {
  app.post('/upload', { preHandler: [verifyToken] }, contentController.uploadImage)
  app.post('/images', { preHandler: [verifyToken] }, contentController.assignImage)
  app.patch('/images/:imageId', { preHandler: guard }, contentController.updateImage)
  app.delete('/images/:imageId', { preHandler: guard }, contentController.deleteImage)
}
