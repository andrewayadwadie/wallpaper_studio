import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createTestApp } from '../../../test/helpers.js'
import type { FastifyInstance } from 'fastify'

describe('Health module', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    app = await createTestApp()
  })

  afterAll(async () => {
    await app.close()
  })

  it('GET /api/v1/health returns 200 with status ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/health' })
    expect(res.statusCode).toBe(200)
    const body = res.json()
    expect(body.success).toBe(true)
    expect(body.data.status).toBe('ok')
    expect(body.data).toHaveProperty('timestamp')
    expect(body.data).toHaveProperty('uptime')
  })
})
