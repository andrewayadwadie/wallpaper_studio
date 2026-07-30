import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import type { FastifyInstance, LightMyRequestResponse } from 'fastify'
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

describe('PATCH /api/v1/media/bulk-update', () => {
  let app: FastifyInstance
  let token: string
  let world: MediaWorld

  const auth = () => ({ Authorization: `Bearer ${token}` })
  const scope = () => ({
    appId: world.appId,
    categoryId: world.imagesCategoryId,
    classificationId: null,
  })

  const patch = async (payload: Record<string, unknown>): Promise<LightMyRequestResponse> =>
    await app.inject({ method: 'PATCH', url: '/api/v1/media/bulk-update', payload, headers: auth() })

  beforeAll(async () => {
    app = await createTestApp()
    const user = await seedTestUser()
    token = await getAuthToken(app, TEST_USER.email, TEST_USER.password)
    world = await seedMediaWorld(user.id)
  })

  beforeEach(async () => {
    await testPrisma.uploadedImage.deleteMany({
      where: { categoryId: { in: [world.imagesCategoryId, world.destinationCategoryId] } },
    })
    await testPrisma.imageAssignment.deleteMany({
      where: { categoryId: { in: [world.imagesCategoryId, world.destinationCategoryId] } },
    })
  })

  afterAll(async () => {
    await cleanupMediaWorld()
    await cleanupTestUser()
    await app.close()
    await testPrisma.$disconnect()
  })

  describe('validation', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/media/bulk-update',
        payload: { scope: scope(), selection: { mode: 'ids', items: [] }, changes: {} },
      })
      expect(res.statusCode).toBe(401)
    })

    it('returns 422 when no field is changed', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })
      const res = await patch({
        scope: scope(),
        selection: { mode: 'ids', items: [{ source: 'upload', id: upload.id }] },
        changes: {},
      })
      expect(res.statusCode).toBe(422)
    })

    it('rejects properties outside the permitted field set', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })
      const res = await patch({
        scope: scope(),
        selection: { mode: 'ids', items: [{ source: 'upload', id: upload.id }] },
        changes: { tags: ['nature'], isPremium: true },
      })
      expect(res.statusCode).toBe(422)
    })

    it('returns 422 when the destination category belongs to another app, changing nothing', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })

      const res = await patch({
        scope: scope(),
        selection: { mode: 'ids', items: [{ source: 'upload', id: upload.id }] },
        changes: { categoryId: world.otherAppCategoryId },
      })

      expect(res.statusCode).toBe(422)
      const unchanged = await testPrisma.uploadedImage.findUnique({ where: { id: upload.id } })
      expect(unchanged?.categoryId).toBe(world.imagesCategoryId)
    })

    it('returns 422 when the destination sub-category is not in the destination category', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })

      const res = await patch({
        scope: scope(),
        selection: { mode: 'ids', items: [{ source: 'upload', id: upload.id }] },
        changes: { categoryId: world.destinationCategoryId, classificationId: world.classificationId },
      })

      expect(res.statusCode).toBe(422)
      const unchanged = await testPrisma.uploadedImage.findUnique({ where: { id: upload.id } })
      expect(unchanged?.categoryId).toBe(world.imagesCategoryId)
    })

    it('returns 404 when the destination category does not exist', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })
      const res = await patch({
        scope: scope(),
        selection: { mode: 'ids', items: [{ source: 'upload', id: upload.id }] },
        changes: { categoryId: RANDOM_UUID },
      })
      expect(res.statusCode).toBe(404)
    })
  })

  describe('applying changes', () => {
    it('changes only the field that was set', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
        isTopRated: false,
      })

      const res = await patch({
        scope: scope(),
        selection: { mode: 'ids', items: [{ source: 'upload', id: upload.id }] },
        changes: { isTopRated: true },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().data.affected).toBe(1)

      const updated = await testPrisma.uploadedImage.findUnique({ where: { id: upload.id } })
      expect(updated?.isTopRated).toBe(true)
      expect(updated?.categoryId).toBe(world.imagesCategoryId)
    })

    it('moves a mixed batch to another category in one request', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })
      const assignment = await createAssignment({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })

      const res = await patch({
        scope: scope(),
        selection: {
          mode: 'ids',
          items: [
            { source: 'upload', id: upload.id },
            { source: 'unsplash', id: assignment.id },
          ],
        },
        changes: { categoryId: world.destinationCategoryId },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().data.affected).toBe(2)

      const movedUpload = await testPrisma.uploadedImage.findUnique({ where: { id: upload.id } })
      const movedAssignment = await testPrisma.imageAssignment.findUnique({
        where: { id: assignment.id },
      })
      expect(movedUpload?.categoryId).toBe(world.destinationCategoryId)
      expect(movedAssignment?.categoryId).toBe(world.destinationCategoryId)
    })
  })

  describe('collisions and immutable fields', () => {
    it('skips a colliding stock image, keeps both records, and moves the rest', async () => {
      const sharedUnsplashId = 'collide-me'

      const moving = await createAssignment({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
        unsplashId: sharedUnsplashId,
      })
      await createAssignment({
        userId: world.userId,
        categoryId: world.destinationCategoryId,
        unsplashId: sharedUnsplashId,
      })
      const alsoMoving = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })

      const res = await patch({
        scope: scope(),
        selection: {
          mode: 'ids',
          items: [
            { source: 'unsplash', id: moving.id },
            { source: 'upload', id: alsoMoving.id },
          ],
        },
        changes: { categoryId: world.destinationCategoryId },
      })

      expect(res.statusCode).toBe(200)
      const data = res.json().data
      expect(data.affected).toBe(1)
      expect(data.failed).toHaveLength(1)
      expect(data.failed[0].reason).toBe('ALREADY_IN_DESTINATION')
      expect(data.failed[0].ref).toEqual({ source: 'unsplash', id: moving.id })

      // Nothing deleted or merged — both records survive.
      const stillThere = await testPrisma.imageAssignment.findUnique({ where: { id: moving.id } })
      expect(stillThere?.categoryId).toBe(world.imagesCategoryId)
      expect(
        await testPrisma.imageAssignment.count({
          where: { unsplashId: sharedUnsplashId },
        }),
      ).toBe(2)

      // The rest of the batch still moved.
      const moved = await testPrisma.uploadedImage.findUnique({ where: { id: alsoMoving.id } })
      expect(moved?.categoryId).toBe(world.destinationCategoryId)
    })

    it('reports IMMUTABLE_SOURCE for a stock image when setting a sub-category, uploads still succeed', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.classificationCategoryId,
      })
      const assignment = await createAssignment({
        userId: world.userId,
        categoryId: world.classificationCategoryId,
      })

      const classificationScope = {
        appId: world.appId,
        categoryId: world.classificationCategoryId,
        classificationId: null,
      }

      const res = await patch({
        scope: classificationScope,
        selection: {
          mode: 'ids',
          items: [
            { source: 'upload', id: upload.id },
            { source: 'unsplash', id: assignment.id },
          ],
        },
        changes: { classificationId: world.classificationId },
      })

      expect(res.statusCode).toBe(200)
      const data = res.json().data
      expect(data.affected).toBe(1)
      expect(data.failed).toHaveLength(1)
      expect(data.failed[0].reason).toBe('IMMUTABLE_SOURCE')

      const updated = await testPrisma.uploadedImage.findUnique({ where: { id: upload.id } })
      expect(updated?.classificationId).toBe(world.classificationId)

      await testPrisma.uploadedImage.delete({ where: { id: upload.id } })
      await testPrisma.imageAssignment.delete({ where: { id: assignment.id } })
    })
  })

  describe('audit trail', () => {
    it('records the applied changes in the audit metadata', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })

      await patch({
        scope: scope(),
        selection: { mode: 'ids', items: [{ source: 'upload', id: upload.id }] },
        changes: { isTopRated: true },
      })

      const row = await testPrisma.auditLog.findFirst({
        where: { action: 'BULK_UPDATE_MEDIA' },
        orderBy: { createdAt: 'desc' },
      })
      const metadata = row?.metadata as { changes: { isTopRated: boolean }; affected: number }
      expect(metadata.changes.isTopRated).toBe(true)
      expect(metadata.affected).toBe(1)
    })
  })
})
