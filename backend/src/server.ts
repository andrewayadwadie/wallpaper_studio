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
  const { unsplashRoutes } = await import('./modules/unsplash/unsplash.routes.js')
  const { contentRoutes } = await import('./modules/content/content.routes.js')
  const { appsRoutes } = await import('./modules/apps/apps.routes.js')
  const { appUsersRoutes } = await import('./modules/app-users/app-users.routes.js')
  const { mobileRoutes } = await import('./modules/mobile/mobile.routes.js')

  await app.register(healthRoutes, { prefix: '/api/v1' })
  await app.register(authRoutes, { prefix: '/api/v1/auth' })
  await app.register(aiRoutes, { prefix: '/api/v1/ai' })
  await app.register(unsplashRoutes, { prefix: '/api/v1/unsplash' })
  await app.register(contentRoutes, { prefix: '/api/v1/content' })
  await app.register(appsRoutes, { prefix: '/api/v1/apps' })
  await app.register(appUsersRoutes, { prefix: '/api/v1/apps' })
  await app.register(mobileRoutes, { prefix: '/api/v1/mobile' })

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
