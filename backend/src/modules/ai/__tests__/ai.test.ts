import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createTestApp, getAuthToken } from '../../../test/helpers.js'
import { seedTestUser, cleanupTestUser } from '../../../test/setup.js'
import { TEST_USER } from '../../../test/fixtures.js'
import type { FastifyInstance } from 'fastify'

describe('AI module', () => {
  let app: FastifyInstance
  let token: string

  beforeAll(async () => {
    app = await createTestApp()
    await seedTestUser()
    token = await getAuthToken(app, TEST_USER.email, TEST_USER.password)
  })

  afterAll(async () => {
    await cleanupTestUser()
    await app.close()
  })

  describe('GET /api/v1/ai/quota', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await app.inject({ method: 'GET', url: '/api/v1/ai/quota' })
      expect(res.statusCode).toBe(401)
    })

    it('returns 200 with quota data when authenticated', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/ai/quota',
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.success).toBe(true)
      expect(body.data).toHaveProperty('used')
      expect(body.data).toHaveProperty('limit')
    })
  })

  describe('GET /api/v1/ai/styles', () => {
    it('returns 200 with styles array', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/ai/styles',
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
    })
  })

  describe('GET /api/v1/ai/providers', () => {
    it('returns 200 with providers list', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/ai/providers',
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.success).toBe(true)
    })
  })

  describe('POST /api/v1/ai/generate', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/ai/generate',
        payload: { prompt: 'A beautiful sunset wallpaper', provider: 'gemini' },
      })
      expect(res.statusCode).toBe(401)
    })

    it('returns 422 when prompt is missing', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/ai/generate',
        payload: { provider: 'gemini' },
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(422)
      const body = res.json()
      expect(body.success).toBe(false)
    })

    it('returns 422 when prompt is empty string', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/ai/generate',
        payload: { prompt: '', provider: 'gemini' },
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(422)
    })
  })

  describe('GET /api/v1/ai/history', () => {
    it('returns 200 with empty array when no history', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/ai/history',
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.success).toBe(true)
    })
  })
})
