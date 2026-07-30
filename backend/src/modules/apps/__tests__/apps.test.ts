import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createTestApp, getAuthToken } from '../../../test/helpers.js'
import { seedTestUser, cleanupTestUser, testPrisma } from '../../../test/setup.js'
import { TEST_USER, TEST_APP, TEST_CATEGORY } from '../../../test/fixtures.js'
import type { FastifyInstance } from 'fastify'

describe('Apps/Categories module', () => {
  let app: FastifyInstance
  let token: string
  let appId: string
  let categoryId: string

  beforeAll(async () => {
    app = await createTestApp()
    await seedTestUser()
    token = await getAuthToken(app, TEST_USER.email, TEST_USER.password)
  })

  afterAll(async () => {
    await testPrisma.category.deleteMany({ where: { app: { name: TEST_APP.name } } })
    await testPrisma.app.deleteMany({ where: { name: TEST_APP.name } })
    await cleanupTestUser()
    await app.close()
  })

  describe('Apps CRUD', () => {
    it('GET /api/v1/apps returns 401 when unauthenticated', async () => {
      const res = await app.inject({ method: 'GET', url: '/api/v1/apps' })
      expect(res.statusCode).toBe(401)
    })

    it('GET /api/v1/apps returns 200 with apps list', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/apps',
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data.apps ?? body.data)).toBe(true)
    })

    it('POST /api/v1/apps creates an app', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/apps',
        payload: { name: TEST_APP.name, platform: 'android' },
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(201)
      const body = res.json()
      expect(body.success).toBe(true)
      appId = body.data.id ?? body.data.app?.id
      expect(appId).toBeTruthy()
    })

    it('POST /api/v1/apps returns 422 when name is missing', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/apps',
        payload: {},
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(422)
    })

    it('GET /api/v1/apps/:id returns the app', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/apps/${appId}`,
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().data.name ?? res.json().data.app?.name).toBe(TEST_APP.name)
    })

    it('PATCH /api/v1/apps/:id updates the app', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: `/api/v1/apps/${appId}`,
        payload: { name: 'Updated App Name' },
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
    })
  })

  describe('Categories CRUD', () => {
    it('POST /api/v1/apps/:appId/categories creates a category', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/api/v1/apps/${appId}/categories`,
        payload: { name: TEST_CATEGORY.name, displayOrder: 0, type: 'images' },
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(201)
      const body = res.json()
      expect(body.success).toBe(true)
      categoryId = body.data.id ?? body.data.category?.id
      expect(categoryId).toBeTruthy()
    })

    it('GET /api/v1/apps/:appId/categories lists categories', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/apps/${appId}/categories`,
        headers: { Authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      const body = res.json()
      expect(body.success).toBe(true)
    })

    it('DELETE /api/v1/apps/:appId/categories/:categoryId deletes a category', async () => {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/apps/${appId}/categories/${categoryId}`,
        headers: { Authorization: `Bearer ${token}` },
      })
      expect([200, 204]).toContain(res.statusCode)
    })

    it('DELETE /api/v1/apps/:id deletes the app', async () => {
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/apps/${appId}`,
        headers: { Authorization: `Bearer ${token}` },
      })
      expect([200, 204]).toContain(res.statusCode)
    })
  })
})
