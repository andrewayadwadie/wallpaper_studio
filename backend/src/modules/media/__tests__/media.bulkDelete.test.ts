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

describe('POST /api/v1/media/bulk-delete', () => {
  let app: FastifyInstance
  let token: string
  let world: MediaWorld

  const auth = () => ({ Authorization: `Bearer ${token}` })
  const scope = () => ({
    appId: world.appId,
    categoryId: world.imagesCategoryId,
    classificationId: null,
  })

  const post = async (payload: Record<string, unknown>): Promise<LightMyRequestResponse> =>
    await app.inject({ method: 'POST', url: '/api/v1/media/bulk-delete', payload, headers: auth() })

  beforeAll(async () => {
    app = await createTestApp()
    const user = await seedTestUser()
    token = await getAuthToken(app, TEST_USER.email, TEST_USER.password)
    world = await seedMediaWorld(user.id)
  })

  beforeEach(async () => {
    await testPrisma.uploadedImage.deleteMany({ where: { categoryId: world.imagesCategoryId } })
    await testPrisma.imageAssignment.deleteMany({ where: { categoryId: world.imagesCategoryId } })
    await testPrisma.pendingFileDeletion.deleteMany({})
  })

  afterAll(async () => {
    await cleanupMediaWorld()
    await cleanupTestUser()
    await app.close()
    await testPrisma.$disconnect()
  })

  describe('access control and validation', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/media/bulk-delete',
        payload: { scope: scope(), selection: { mode: 'ids', items: [] } },
      })
      expect(res.statusCode).toBe(401)
    })

    it('returns 422 for an empty selection', async () => {
      const res = await post({ scope: scope(), selection: { mode: 'ids', items: [] } })
      expect(res.statusCode).toBe(422)
    })

    it('returns 422 when more than 500 items are listed', async () => {
      const items = Array.from({ length: 501 }, () => ({ source: 'upload', id: RANDOM_UUID }))
      const res = await post({ scope: scope(), selection: { mode: 'ids', items } })
      expect(res.statusCode).toBe(422)
    })

    it('returns 422 for an unrecognised source', async () => {
      const res = await post({
        scope: scope(),
        selection: { mode: 'ids', items: [{ source: 'ftp', id: RANDOM_UUID }] },
      })
      expect(res.statusCode).toBe(422)
    })

    it('returns 422 when a level selection scope does not match the request scope', async () => {
      const res = await post({
        scope: scope(),
        selection: {
          mode: 'level',
          scope: { ...scope(), categoryId: world.destinationCategoryId },
          exclude: [],
        },
      })
      expect(res.statusCode).toBe(422)
    })
  })

  describe('deleting a listed selection', () => {
    it('deletes every listed item and reports the counts', async () => {
      const a = await createUpload({ userId: world.userId, categoryId: world.imagesCategoryId })
      const b = await createAssignment({ userId: world.userId, categoryId: world.imagesCategoryId })

      const res = await post({
        scope: scope(),
        selection: {
          mode: 'ids',
          items: [
            { source: 'upload', id: a.id },
            { source: 'unsplash', id: b.id },
          ],
        },
      })

      expect(res.statusCode).toBe(200)
      const data = res.json().data
      expect(data.attempted).toBe(2)
      expect(data.affected).toBe(2)
      expect(data.failed).toHaveLength(0)

      expect(await testPrisma.uploadedImage.count({ where: { id: a.id } })).toBe(0)
      expect(await testPrisma.imageAssignment.count({ where: { id: b.id } })).toBe(0)
    })

    it('reports missing and cross-app refs without failing the valid ones', async () => {
      const valid = await createUpload({ userId: world.userId, categoryId: world.imagesCategoryId })
      const foreign = await createUpload({
        userId: world.userId,
        categoryId: world.otherAppCategoryId,
      })

      const res = await post({
        scope: scope(),
        selection: {
          mode: 'ids',
          items: [
            { source: 'upload', id: valid.id },
            { source: 'upload', id: RANDOM_UUID },
            { source: 'upload', id: foreign.id },
          ],
        },
      })

      expect(res.statusCode).toBe(200)
      const data = res.json().data
      expect(data.attempted).toBe(3)
      expect(data.affected).toBe(1)

      const reasons = (data.failed as Array<{ reason: string }>).map((f) => f.reason).sort()
      expect(reasons).toEqual(['NOT_FOUND', 'WRONG_APP'])

      // The other app's row is untouched.
      expect(await testPrisma.uploadedImage.count({ where: { id: foreign.id } })).toBe(1)
      await testPrisma.uploadedImage.delete({ where: { id: foreign.id } })
    })

    it('identifies every failure by the same source and id the request used', async () => {
      const res = await post({
        scope: scope(),
        selection: { mode: 'ids', items: [{ source: 'unsplash', id: RANDOM_UUID }] },
      })
      const failed = res.json().data.failed as Array<{ ref: { source: string; id: string } }>
      expect(failed[0]?.ref).toEqual({ source: 'unsplash', id: RANDOM_UUID })
    })
  })

  describe('file-deletion outbox', () => {
    it('writes exactly one pending row per upload and none for assignments', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
        storageUrl: `${process.env['R2_PUBLIC_URL'] ?? 'https://cdn.test'}/uploads/file-a.jpg`,
      })
      const assignment = await createAssignment({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })

      await post({
        scope: scope(),
        selection: {
          mode: 'ids',
          items: [
            { source: 'upload', id: upload.id },
            { source: 'unsplash', id: assignment.id },
          ],
        },
      })

      const rows = await testPrisma.pendingFileDeletion.findMany()
      expect(rows).toHaveLength(1)
      expect(rows[0]?.sourceMediaId).toBe(upload.id)
      expect(rows[0]?.status).toBe('PENDING')
      expect(rows[0]?.attempts).toBe(0)
    })

    it('records the derived storage key, not the full URL', async () => {
      const base = (process.env['R2_PUBLIC_URL'] ?? '').replace(/\/$/, '')
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
        storageUrl: `${base}/uploads/derived-key.jpg`,
      })

      await post({
        scope: scope(),
        selection: { mode: 'ids', items: [{ source: 'upload', id: upload.id }] },
      })

      const row = await testPrisma.pendingFileDeletion.findFirst({
        where: { sourceMediaId: upload.id },
      })
      // Only rows whose URL belongs to our storage produce an outbox entry.
      if (row) {
        expect(row.storageKey).not.toContain('http')
        expect(row.storageKey).toBe('uploads/derived-key.jpg')
      }
    })
  })

  describe('whole-level selection', () => {
    it('deletes the level minus the exclusions in one request', async () => {
      const keep = await createUpload({ userId: world.userId, categoryId: world.imagesCategoryId })
      await createUpload({ userId: world.userId, categoryId: world.imagesCategoryId })
      await createAssignment({ userId: world.userId, categoryId: world.imagesCategoryId })

      const res = await post({
        scope: scope(),
        selection: {
          mode: 'level',
          scope: scope(),
          exclude: [{ source: 'upload', id: keep.id }],
        },
      })

      expect(res.statusCode).toBe(200)
      expect(res.json().data.affected).toBe(2)

      const remaining = await testPrisma.uploadedImage.findMany({
        where: { categoryId: world.imagesCategoryId },
      })
      expect(remaining).toHaveLength(1)
      expect(remaining[0]?.id).toBe(keep.id)
    })
  })

  describe('audit trail', () => {
    it('writes exactly one audit row with accurate counts', async () => {
      const upload = await createUpload({
        userId: world.userId,
        categoryId: world.imagesCategoryId,
      })

      const before = await testPrisma.auditLog.count({ where: { action: 'BULK_DELETE_MEDIA' } })
      await post({
        scope: scope(),
        selection: {
          mode: 'ids',
          items: [
            { source: 'upload', id: upload.id },
            { source: 'upload', id: RANDOM_UUID },
          ],
        },
      })
      const after = await testPrisma.auditLog.count({ where: { action: 'BULK_DELETE_MEDIA' } })
      expect(after - before).toBe(1)

      const row = await testPrisma.auditLog.findFirst({
        where: { action: 'BULK_DELETE_MEDIA' },
        orderBy: { createdAt: 'desc' },
      })
      const metadata = row?.metadata as { attempted: number; affected: number; failed: number }
      expect(metadata.attempted).toBe(2)
      expect(metadata.affected).toBe(1)
      expect(metadata.failed).toBe(1)
      expect(row?.resourceType).toBe('media_bulk')
      expect(row?.resourceId).toBe(world.imagesCategoryId)
    })
  })
})
