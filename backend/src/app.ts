import path from 'path'
import Fastify from 'fastify'
import fastifyCookie from '@fastify/cookie'
import fastifyCors from '@fastify/cors'
import fastifyHelmet from '@fastify/helmet'
import fastifyJwt from '@fastify/jwt'
import fastifyMultipart from '@fastify/multipart'
import fastifyRateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import { env } from './shared/config/env.js'
import { redis } from './shared/lib/redis.js'
import { errorHandler } from './shared/middleware/errorHandler.js'
import { requestLogger } from './shared/middleware/requestLogger.js'

export async function buildApp() {
  const app = Fastify({
    logger: false, // We use our own Pino logger
    requestIdHeader: 'x-request-id',
    genReqId: () => crypto.randomUUID(),
  })

  // Security headers
  await app.register(fastifyHelmet, {
    contentSecurityPolicy: false, // Frontend handles CSP separately
  })

  // CORS
  const allowedOrigins = env.CORS_ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  await app.register(fastifyCors, {
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })

  // Rate limiting (global, 100 req/min/IP via Redis)
  await app.register(fastifyRateLimit, {
    max: 100,
    timeWindow: '1 minute',
    redis,
    keyGenerator: (request) => request.ip,
    errorResponseBuilder: () => ({
      success: false,
      data: null,
      message: 'Too many requests. Please try again later.',
    }),
  })

  // Multipart file upload (10 MB global cap; individual handlers may enforce lower limits)
  await app.register(fastifyMultipart, {
    limits: { fileSize: 10 * 1024 * 1024 },
  })

  // Static file serving for local uploads (dev only)
  if (env.STORAGE_PROVIDER === 'local') {
    await app.register(fastifyStatic, {
      root: path.resolve(env.UPLOAD_DIR),
      prefix: '/uploads/',
    })
  }

  // Cookie support (for httpOnly refresh token)
  await app.register(fastifyCookie)

  // JWT (access token only — refresh token is raw and hashed manually)
  await app.register(fastifyJwt, {
    secret: env.JWT_ACCESS_SECRET,
    sign: { expiresIn: '15m', algorithm: 'HS256' },
  })

  // Request logger hook (logs 4xx/5xx + slow requests)
  app.addHook('onRequest', requestLogger)

  // Global error handler
  app.setErrorHandler(errorHandler)

  return app
}
