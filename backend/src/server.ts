import 'dotenv/config'
import { env } from './shared/config/env.js'
import { prisma } from './shared/lib/prisma.js'
import { redis } from './shared/lib/redis.js'
import { logger } from './shared/utils/logger.js'
import { buildApp } from './app.js'

const SHUTDOWN_GRACE_MS = 10_000

async function start() {
  const app = await buildApp()

  // Register route modules
  const { healthRoutes } = await import('./modules/health/health.routes.js')
  const { authRoutes } = await import('./modules/auth/auth.routes.js')
  const { aiRoutes } = await import('./modules/ai/ai.routes.js')
  const { unsplashRoutes } = await import('./modules/unsplash/unsplash.routes.js')
  const { contentRoutes } = await import('./modules/content/content.routes.js')
  const { appsRoutes } = await import('./modules/apps/apps.routes.js')
  const { appUsersRoutes } = await import('./modules/app-users/app-users.routes.js')
  const { mobileRoutes } = await import('./modules/mobile/mobile.routes.js')
  const { mediaRoutes } = await import('./modules/media/media.routes.js')

  await app.register(healthRoutes, { prefix: '/api/v1' })
  await app.register(authRoutes, { prefix: '/api/v1/auth' })
  await app.register(aiRoutes, { prefix: '/api/v1/ai' })
  await app.register(unsplashRoutes, { prefix: '/api/v1/unsplash' })
  await app.register(contentRoutes, { prefix: '/api/v1/content' })
  await app.register(appsRoutes, { prefix: '/api/v1/apps' })
  await app.register(appUsersRoutes, { prefix: '/api/v1/apps' })
  await app.register(mobileRoutes, { prefix: '/api/v1/mobile' })
  // Declares its own full paths (/apps/... and /media/...) under one prefix
  await app.register(mediaRoutes, { prefix: '/api/v1' })

  // Reclaims stored files after media records are deleted (spec FR-026a)
  const { startFileDeletionWorker, stopFileDeletionWorker } = await import(
    './queues/fileDeletion.worker.js'
  )
  const { closeFileDeletionQueue } = await import('./queues/fileDeletion.queue.js')
  startFileDeletionWorker()

  try {
    await app.listen({ port: env.PORT, host: '0.0.0.0' })
    logger.info({ msg: `Server listening on port ${env.PORT}`, port: env.PORT, env: env.NODE_ENV })
  } catch (err) {
    logger.fatal({ msg: 'Failed to start server', error: (err as Error).message })
    process.exit(1)
  }

  let shuttingDown = false

  async function shutdown(signal: string) {
    if (shuttingDown) return
    shuttingDown = true

    logger.info({ msg: `${signal} received, draining connections` })

    const forceExit = setTimeout(() => {
      logger.fatal({ msg: 'Graceful shutdown timed out, forcing exit' })
      process.exit(1)
    }, SHUTDOWN_GRACE_MS)
    forceExit.unref()

    try {
      await app.close()
      await stopFileDeletionWorker()
      await closeFileDeletionQueue()
      await prisma.$disconnect()
      await redis.quit()
      clearTimeout(forceExit)
      logger.info({ msg: 'Shutdown complete' })
      process.exit(0)
    } catch (err) {
      logger.fatal({ msg: 'Error during shutdown', error: (err as Error).message })
      process.exit(1)
    }
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'))
  process.on('SIGINT', () => void shutdown('SIGINT'))
}

void start()
