import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createTestApp, getAuthToken } from '../../../test/helpers.js'
import { seedTestUser, cleanupTestUser } from '../../../test/setup.js'
import { TEST_USER } from '../../../test/fixtures.js'
import type { FastifyInstance } from 'fastify'

describe('Auth module', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    app = await createTestApp()
    await seedTestUser()
  })

  afterAll(async () => {
    await cleanupTestUser()
    await app.close()
  })

  describe('POST /api/v1/auth/login', () => {
    it('returns 200 with accessToken and sets httpOnly cookie on valid credentials', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { email: TEST_USER.email, password: TEST_USER.password },
      })

      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.success).toBe(true)
      expect(body.data.accessToken).toBeTruthy()
      expect(res.headers['set-cookie']).toBeDefined()
    })

    it('returns 401 on wrong password', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { email: TEST_USER.email, password: 'WrongPass!' },
      })

      expect(res.statusCode).toBe(401)
      expect(res.json().success).toBe(false)
    })

    it('returns 422 on missing email', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { password: TEST_USER.password },
      })

      expect(res.statusCode).toBe(422)
    })
  })

  describe('POST /api/v1/auth/logout', () => {
    it('returns 401 when no token provided', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/logout',
      })

      expect(res.statusCode).toBe(401)
    })

    it('returns 200 on valid logout', async () => {
      const token = await getAuthToken(app, TEST_USER.email, TEST_USER.password)

      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/logout',
        headers: { Authorization: `Bearer ${token}` },
      })

      expect(res.statusCode).toBe(200)
    })
  })

  describe('PATCH /api/v1/auth/me', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/auth/me',
        payload: { email: 'new@test.com' },
      })

      expect(res.statusCode).toBe(401)
    })
  })
})
