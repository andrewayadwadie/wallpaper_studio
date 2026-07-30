import type { FastifyInstance, FastifyRequest } from 'fastify'
import { verifyToken } from '../../shared/middleware/verifyToken.js'
import { verifyAdmin } from '../../shared/middleware/verifyAdmin.js'
import { mediaController } from './media.controller.js'

const guard = [verifyToken, verifyAdmin]

/**
 * Rate limits are keyed by administrator rather than IP: two admins behind one
 * office NAT must not throttle each other, and mass deletion needs a tighter
 * bound than ordinary browsing (spec FR-033).
 */
const byUser = (request: FastifyRequest) => request.user?.sub ?? request.ip

export async function mediaRoutes(app: FastifyInstance) {
  // Infinite scroll legitimately fires many requests.
  app.get(
    '/apps/:appId/categories/:categoryId/children',
    {
      preHandler: guard,
      config: { rateLimit: { max: 240, timeWindow: '1 minute', keyGenerator: byUser } },
    },
    mediaController.getChildren,
  )

  // Irreversible — 20 batches per minute is ~10,000 items, far above human use.
  app.post(
    '/media/bulk-delete',
    {
      preHandler: guard,
      config: { rateLimit: { max: 20, timeWindow: '1 minute', keyGenerator: byUser } },
    },
    mediaController.bulkDelete,
  )

  // Reversible, so looser than delete but still bounded.
  app.patch(
    '/media/bulk-update',
    {
      preHandler: guard,
      config: { rateLimit: { max: 40, timeWindow: '1 minute', keyGenerator: byUser } },
    },
    mediaController.bulkUpdate,
  )
}
