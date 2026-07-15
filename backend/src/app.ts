import fs from 'fs'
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
    trustProxy: env.TRUST_PROXY,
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

  // Multipart file upload (20 MB global cap; individual handlers may enforce lower limits)
  await app.register(fastifyMultipart, {
    limits: { fileSize: 20 * 1024 * 1024 },
  })

  // Static file serving for local uploads (dev only)
  if (env.STORAGE_PROVIDER === 'local') {
    await app.register(fastifyStatic, {
      root: path.resolve(env.UPLOAD_DIR),
      prefix: '/uploads/',
    })
  }

  // Serve the built dashboard SPA from the same origin as the API (single-image deployment)
  if (env.SERVE_FRONTEND) {
    const publicRoot = path.resolve('public')
    const indexHtml = fs.readFileSync(path.join(publicRoot, 'index.html'))

    await app.register(fastifyStatic, {
      root: publicRoot,
      prefix: '/',
      decorateReply: false,
    })

    app.setNotFoundHandler((request, reply) => {
      const isBrowserNavigation =
        (request.method === 'GET' || request.method === 'HEAD') &&
        !request.url.startsWith('/api/') &&
        !request.url.startsWith('/uploads/')

      if (isBrowserNavigation) {
        return reply.status(200).type('text/html').send(indexHtml)
      }

      return reply.status(404).send({ success: false, data: null, message: 'Not found' })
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
