import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createTestApp, getAuthToken } from '../../../test/helpers.js'
import { seedTestUser, cleanupTestUser } from '../../../test/setup.js'
import { TEST_USER } from '../../../test/fixtures.js'
import type { FastifyInstance } from 'fastify'

describe('Unsplash module', () => {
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

  describe('GET /api/v1/unsplash/categories', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await app.inject({ method: 'GET', url: '/api/v1/unsplash/categories' })
      expect(res.statusCode).toBe(401)
    })

    it('returns 200 or 502 with categories list (depends on Unsplash API availability)', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/unsplash/categories',
        headers: { Authorization: `Bearer ${token}` },
      })
      // 200 if Unsplash API is available, 502 if API key not set in test env
      expect([200, 502]).toContain(res.statusCode)
      const body = res.json()
      expect(body).toHaveProperty('success')
    })
  })

  describe('GET /api/v1/unsplash/search', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await app.inject({ method: 'GET', url: '/api/v1/unsplash/search?query=nature' })
      expect(res.statusCode).toBe(401)
    })

    it('returns 422 when query param is missing', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/unsplash/search',
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(422)
    })

    it('returns 200 or 502 with search results (depends on Unsplash API availability)', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/unsplash/search?query=nature',
        headers: { Authorization: `Bearer ${token}` },
      })
      expect([200, 502]).toContain(res.statusCode)
      const body = res.json()
      expect(body).toHaveProperty('success')
    })
  })
})
