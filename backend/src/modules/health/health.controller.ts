import type { FastifyReply, FastifyRequest } from 'fastify'
import { prisma } from '../../shared/lib/prisma.js'
import { redis } from '../../shared/lib/redis.js'
import { logger } from '../../shared/utils/logger.js'

export async function healthCheck(request: FastifyRequest, reply: FastifyReply) {
  const startTime = Date.now()

  let dbStatus: 'ok' | 'error' = 'ok'
  let redisStatus: 'ok' | 'error' = 'ok'

  try {
    await prisma.$queryRaw`SELECT 1`
  } catch (err) {
    dbStatus = 'error'
    logger.error({ msg: 'Health check: database unreachable', error: (err as Error).message })
  }

  try {
    const pong = await redis.ping()
    if (pong !== 'PONG') redisStatus = 'error'
  } catch (err) {
    redisStatus = 'error'
    logger.error({ msg: 'Health check: Redis unreachable', error: (err as Error).message })
  }

  const isHealthy = dbStatus === 'ok' && redisStatus === 'ok'
  const status = isHealthy ? 'ok' : 'degraded'
  const statusCode = isHealthy ? 200 : 503

  const responseTime = Date.now() - startTime
  if (responseTime > 500) {
    logger.warn({ msg: 'Health check response slow', durationMs: responseTime })
  }

  return reply.status(statusCode).send({
    success: isHealthy,
    data: {
      status,
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      services: {
        database: dbStatus,
        redis: redisStatus,
      },
    },
    message: isHealthy ? 'Service is healthy' : 'Service is degraded',
  })
}
