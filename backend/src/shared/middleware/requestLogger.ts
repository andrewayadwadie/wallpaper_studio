import type { FastifyReply, FastifyRequest } from 'fastify'
import { logger } from '../utils/logger.js'

const SLOW_REQUEST_THRESHOLD_MS = 2000

export function requestLogger(request: FastifyRequest, reply: FastifyReply, done: () => void) {
  const startTime = Date.now()

  reply.raw.on('finish', () => {
    const durationMs = Date.now() - startTime
    const statusCode = reply.statusCode
    const requestId = request.id as string

    if (statusCode >= 400) {
      const level = statusCode >= 500 ? 'error' : 'warn'
      logger[level]({
        msg: `HTTP ${statusCode}`,
        requestId,
        method: request.method,
        path: request.url,
        statusCode,
        durationMs,
        userId: (request as { user?: { sub?: string } }).user?.sub,
      })
    }

    if (durationMs > SLOW_REQUEST_THRESHOLD_MS) {
      logger.warn({
        msg: 'Slow request detected',
        requestId,
        method: request.method,
        path: request.url,
        statusCode,
        durationMs,
      })
    }
  })

  done()
}
