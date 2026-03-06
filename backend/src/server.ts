import 'dotenv/config'
import { env } from './shared/config/env.js'
import { logger } from './shared/utils/logger.js'
import { buildApp } from './app.js'

async function start() {
  const app = await buildApp()

  // Register route modules
  const { healthRoutes } = await import('./modules/health/health.routes.js')
  const { authRoutes } = await import('./modules/auth/auth.routes.js')
  const { aiRoutes } = await import('./modules/ai/ai.routes.js')

  await app.register(healthRoutes, { prefix: '/api/v1' })
  await app.register(authRoutes, { prefix: '/api/v1/auth' })
  await app.register(aiRoutes, { prefix: '/api/v1/ai' })

  try {
    await app.listen({ port: env.PORT, host: '0.0.0.0' })
    logger.info({ msg: `Server listening on port ${env.PORT}`, port: env.PORT, env: env.NODE_ENV })
  } catch (err) {
    logger.fatal({ msg: 'Failed to start server', error: (err as Error).message })
    process.exit(1)
  }
}

process.on('SIGTERM', async () => {
  logger.info({ msg: 'SIGTERM received, shutting down gracefully' })
  process.exit(0)
})

process.on('SIGINT', async () => {
  logger.info({ msg: 'SIGINT received, shutting down gracefully' })
  process.exit(0)
})

void start()
