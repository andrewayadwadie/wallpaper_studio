import fastify from 'fastify'
import type { VercelRequest, VercelResponse } from '@vercel/node'

import { buildApp } from '../src/app'

const VERCEL_TIMEOUT = 9000

async function handler(
  request: VercelRequest,
  response: VercelResponse,
): Promise<void> {
  const method = request.method?.toUpperCase()
  const url = new URL(request.url || '/', `http://${request.headers.host}`)

  console.log(`[${new Date().toISOString()}] ${method} ${url.pathname}`)

  const app = await buildApp()

  try {
    const start = Date.now()

    if (method === 'OPTIONS') {
      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH')
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Content-Length')
      response.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*')
      response.setHeader('Access-Control-Max-Age', '86400')

      response.status(204).end()
      return
    }

    const requestOptions: any = {
      method,
      url: url.pathname,
      headers: request.headers,
      body: request.body,
      query: url.searchParams.toString(),
    }

    let body: Buffer | null = null

    if (method !== 'GET' && method !== 'HEAD' && request.body) {
      body = Buffer.isBuffer(request.body)
        ? request.body
        : Buffer.from(JSON.stringify(request.body), 'utf-8')
    }

    const appResponse: any = await app.inject(requestOptions)

    const duration = Date.now() - start

    if (appResponse) {
      const statusCode = (appResponse as any).statusCode

      const headers = appResponse.getHeaders?.()

      if (headers) {
        for (const [key, value] of Object.entries(headers)) {
          if (value !== undefined && value !== null) {
            response.setHeader(key, value as string)
          }
        }
      }

      if (duration > VERCEL_TIMEOUT) {
        console.warn(`[${new Date().toISOString()}] Slow request: ${method} ${url.pathname} took ${duration}ms`)
      }

      response.status(statusCode).send(appResponse.payload || '')
    } else {
      response.status(503).end('Service Unavailable')
    }

    const totalDuration = Date.now() - start
    console.log(`[${new Date().toISOString()}] ${method} ${url.pathname} ${statusCode || 503} ${totalDuration}ms`)

  } catch (error) {
    console.error(`[${new Date().toISOString()}] Error processing ${method} ${url.pathname}:`, error)

    if (!response.headersSent) {
      response.status(500).json({
        status: 'error',
        message: 'Internal Server Error',
        code: 'INTERNAL_ERROR',
        timestamp: new Date().toISOString(),
      })
    }
  }
}

export default handler
