import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { createTestApp, getAuthToken } from '../../../test/helpers.js'
import { seedTestUser, cleanupTestUser, testPrisma } from '../../../test/setup.js'
import { TEST_USER } from '../../../test/fixtures.js'
import {
  seedMediaWorld,
  cleanupMediaWorld,
  createUpload,
  createAssignment,
  type MediaWorld,
} from '../../../test/mediaFixtures.js'

const RANDOM_UUID = '00000000-0000-4000-8000-000000000000'

describe('GET /api/v1/apps/:appId/categories/:categoryId/children', () => {
  let app: FastifyInstance
  let token: string
  let world: MediaWorld

  const url = (categoryId: string, query = '') =>
    `/api/v1/apps/${world.appId}/categories/${categoryId}/children${query}`

  const auth = () => ({ Authorization: `Bearer ${token}` })

  beforeAll(async () => {
    app = await createTestApp()
    const user = await seedTestUser()
    token = await getAuthToken(app, TEST_USER.email, TEST_USER.password)
    world = await seedMediaWorld(user.id)

    // 5 uploads and 5 assignments interleaved in time, so the merge across the
    // two stores is genuinely exercised rather than accidentally ordered.
    const base = Date.parse('2026-07-01T00:00:00.000Z')
    for (let i = 0; i < 5; i++) {
      await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
        createdAt: new Date(base + i * 2 * 60_000),
      })
      await createAssignment({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
        assignedAt: new Date(base + (i * 2 + 1) * 60_000),
      })
    }

    // Classification category: 3 in the sub-category, 2 unassigned.
    for (let i = 0; i < 3; i++) {
      await createUpload({
        userId: world.userId,
        categoryId: world.classificationCategoryId,
        classificationId: world.classificationId,
      })
    }
    for (let i = 0; i < 2; i++) {
      await createUpload({
        userId: world.userId,
        categoryId: world.classificationCategoryId,
        classificationId: null,
      })
    }
  })

  afterAll(async () => {
    await cleanupMediaWorld()
    await cleanupTestUser()
    await app.close()
    await testPrisma.$disconnect()
  })

  describe('access control', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await app.inject({ method: 'GET', url: url(world.imagesCategoryId) })
      expect(res.statusCode).toBe(401)
    })

    it('returns 404 for a category belonging to another app', async () => {
      const res = await app.inject({
        method: 'GET',
        url: `/api/v1/apps/${world.appId}/categories/${world.otherAppCategoryId}/children`,
        headers: auth(),
      })
      expect(res.statusCode).toBe(404)
    })

    it('returns 404 for a category that does not exist', async () => {
      const res = await app.inject({ method: 'GET', url: url(RANDOM_UUID), headers: auth() })
      expect(res.statusCode).toBe(404)
    })
  })

  describe('validation', () => {
    it('returns 422 for a malformed cursor', async () => {
      const res = await app.inject({
        method: 'GET',
        url: url(world.imagesCategoryId, '?cursor=not-a-real-cursor'),
        headers: auth(),
      })
      expect(res.statusCode).toBe(422)
    })

    it('returns 422 when limit is above the maximum', async () => {
      const res = await app.inject({
        method: 'GET',
        url: url(world.imagesCategoryId, '?limit=101'),
        headers: auth(),
      })
      expect(res.statusCode).toBe(422)
    })

    it('returns 422 for "unassigned" on a non-classification category', async () => {
      const res = await app.inject({
        method: 'GET',
        url: url(world.imagesCategoryId, '?classificationId=unassigned'),
        headers: auth(),
      })
      expect(res.statusCode).toBe(422)
    })
  })

  describe('media level', () => {
    it('returns the first page with the level total', async () => {
      const res = await app.inject({
        method: 'GET',
        url: url(world.imagesCategoryId, '?limit=4'),
        headers: auth(),
      })
      expect(res.statusCode).toBe(200)

      const body = res.json()
      expect(body.success).toBe(true)
      expect(body.data.kind).toBe('MEDIA')
      expect(body.data.total).toBe(10)
      expect(body.data.items).toHaveLength(4)
      expect(body.data.nextCursor).toBeTruthy()
    })

    it('every item carries an explicit source and id', async () => {
      const res = await app.inject({
        method: 'GET',
        url: url(world.imagesCategoryId),
        headers: auth(),
      })
      const items = res.json().data.items as Array<{ source: string; id: string }>
      expect(items.length).toBeGreaterThan(0)
      for (const item of items) {
        expect(['upload', 'unsplash']).toContain(item.source)
        expect(item.id).toBeTruthy()
      }
      // Both stores are represented in one grid.
      expect(new Set(items.map((i) => i.source)).size).toBe(2)
    })

    it('paginates without repeating or skipping an item', async () => {
      const seen: string[] = []
      let cursor: string | null = null
      let guard = 0

      do {
        const res: Awaited<ReturnType<typeof app.inject>> = await app.inject({
          method: 'GET',
          url: url(world.imagesCategoryId, `?limit=3${cursor ? `&cursor=${cursor}` : ''}`),
          headers: auth(),
        })
        expect(res.statusCode).toBe(200)
        const data = res.json().data
        for (const item of data.items as Array<{ source: string; id: string }>) {
          seen.push(`${item.source}:${item.id}`)
        }
        cursor = data.nextCursor
      } while (cursor && ++guard < 10)

      expect(seen).toHaveLength(10)
      expect(new Set(seen).size).toBe(10)
    })

    it('orders items newest first across both sources', async () => {
      const res = await app.inject({
        method: 'GET',
        url: url(world.imagesCategoryId),
        headers: auth(),
      })
      const items = res.json().data.items as Array<{ createdAt: string }>
      const times = items.map((i) => Date.parse(i.createdAt))
      const sorted = [...times].sort((a, b) => b - a)
      expect(times).toEqual(sorted)
    })
  })

  describe('groups level', () => {
    it('returns sub-categories with counts for a classification category', async () => {
      const res = await app.inject({
        method: 'GET',
        url: url(world.classificationCategoryId),
        headers: auth(),
      })
      expect(res.statusCode).toBe(200)

      const body = res.json()
      expect(body.data.kind).toBe('GROUPS')
      expect(body.data.nextCursor).toBeNull()

      const sub = (body.data.items as Array<{ kind: string; id: string; itemCount: number }>).find(
        (i) => i.kind === 'classification',
      )
      expect(sub?.id).toBe(world.classificationId)
      expect(sub?.itemCount).toBe(3)
    })

    it('includes an unassigned entry when such media exists', async () => {
      const res = await app.inject({
        method: 'GET',
        url: url(world.classificationCategoryId),
        headers: auth(),
      })
      const unassigned = (
        res.json().data.items as Array<{ kind: string; id: null; itemCount: number }>
      ).find((i) => i.kind === 'unassigned')

      expect(unassigned).toBeDefined()
      expect(unassigned?.id).toBeNull()
      expect(unassigned?.itemCount).toBe(2)
    })

    it('omits the unassigned entry when its count is zero', async () => {
      const empty = await testPrisma.category.create({
        data: { name: 'Empty Classification', appId: world.appId, type: 'IMAGE_CLASSIFICATION' },
      })

      const res = await app.inject({ method: 'GET', url: url(empty.id), headers: auth() })
      const items = res.json().data.items as Array<{ kind: string }>
      expect(items.some((i) => i.kind === 'unassigned')).toBe(false)

      await testPrisma.category.delete({ where: { id: empty.id } })
    })

    it('returns only unassigned uploads when scoped to "unassigned"', async () => {
      const res = await app.inject({
        method: 'GET',
        url: url(world.classificationCategoryId, '?classificationId=unassigned'),
        headers: auth(),
      })
      expect(res.statusCode).toBe(200)

      const body = res.json()
      expect(body.data.kind).toBe('MEDIA')
      expect(body.data.total).toBe(2)
      for (const item of body.data.items as Array<{ classificationId: string | null }>) {
        expect(item.classificationId).toBeNull()
      }
    })

    it('returns only that sub-category media when scoped to a classification', async () => {
      const res = await app.inject({
        method: 'GET',
        url: url(world.classificationCategoryId, `?classificationId=${world.classificationId}`),
        headers: auth(),
      })
      const body = res.json()
      expect(body.data.kind).toBe('MEDIA')
      expect(body.data.total).toBe(3)
      for (const item of body.data.items as Array<{ classificationId: string | null }>) {
        expect(item.classificationId).toBe(world.classificationId)
      }
    })
  })
})
