import 'dotenv/config'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../app.js'

/**
 * Build a fully-configured Fastify app with all routes registered.
 * Use in beforeAll() and close in afterAll().
 */
export async function createTestApp(): Promise<FastifyInstance> {
  const app = await buildApp()

  const { healthRoutes } = await import('../modules/health/health.routes.js')
  const { authRoutes } = await import('../modules/auth/auth.routes.js')
  const { aiRoutes } = await import('../modules/ai/ai.routes.js')
  const { unsplashRoutes } = await import('../modules/unsplash/unsplash.routes.js')
  const { contentRoutes } = await import('../modules/content/content.routes.js')
  const { appsRoutes } = await import('../modules/apps/apps.routes.js')
  const { mediaRoutes } = await import('../modules/media/media.routes.js')

  await app.register(healthRoutes, { prefix: '/api/v1' })
  await app.register(authRoutes, { prefix: '/api/v1/auth' })
  await app.register(aiRoutes, { prefix: '/api/v1/ai' })
  await app.register(unsplashRoutes, { prefix: '/api/v1/unsplash' })
  await app.register(contentRoutes, { prefix: '/api/v1/content' })
  await app.register(appsRoutes, { prefix: '/api/v1/apps' })
  await app.register(mediaRoutes, { prefix: '/api/v1' })

  await app.ready()
  return app
}

/**
 * Log in with the given credentials and return the access token.
 */
export async function getAuthToken(
  app: FastifyInstance,
  email: string,
  password: string,
): Promise<string> {
  const res = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email, password },
  })
  const body = res.json<{ success: boolean; data: { accessToken: string } }>()
  if (!body.success) {
    throw new Error(`Login failed: ${res.body}`)
  }
  return body.data.accessToken
}
