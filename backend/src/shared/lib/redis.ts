import Redis from 'ioredis'
import { env } from '../config/env.js'
import { logger } from '../utils/logger.js'

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false,
  retryStrategy: (times) => {
    if (times > 5) {
      logger.error({ msg: 'Redis connection failed after 5 retries' })
      return null
    }
    return Math.min(times * 200, 2000)
  },
})

redis.on('connect', () => logger.info({ msg: 'Redis connected' }))
redis.on('error', (err: Error) => logger.error({ msg: 'Redis error', error: err.message }))
redis.on('close', () => logger.warn({ msg: 'Redis connection closed' }))

process.on('beforeExit', async () => {
  await redis.quit()
})
