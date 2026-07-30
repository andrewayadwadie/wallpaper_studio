import { Prisma, type CategoryType } from '@prisma/client'
import { prisma } from '../../shared/lib/prisma.js'
import { deriveStorageKey, currentStorageProvider } from '../../shared/services/storage.service.js'
import { compareMediaKeys, type MediaCursor } from './media.cursor.js'
import type { GroupItem, MediaItem, MediaRef, MediaSource } from './media.schema.js'

/**
 * The only layer in this feature that talks to Prisma (constitution I).
 *
 * A category's media lives in two tables, so every read merges
 * `uploaded_images` with `image_assignments` and every write partitions the
 * reference set by source first.
 */

export interface ResolvedScope {
  appId: string
  categoryId: string
  /** null = the category itself; a uuid = that sub-category; 'unassigned' = uploads with no sub-category */
  classificationId: string | 'unassigned' | null
}

interface OrderedRow {
  ts: Date
  source: MediaSource
  id: string
  item: MediaItem
}

/** Assignments never carry a classification, so they are excluded from sub-category levels. */
function assignmentsApply(scope: ResolvedScope): boolean {
  return scope.classificationId === null
}

function uploadedWhere(scope: ResolvedScope): Prisma.UploadedImageWhereInput {
  if (scope.classificationId === null) {
    return { categoryId: scope.categoryId }
  }
  if (scope.classificationId === 'unassigned') {
    return { categoryId: scope.categoryId, classificationId: null }
  }
  return { categoryId: scope.categoryId, classificationId: scope.classificationId }
}

/**
 * Keyset predicate for the ordering key (ts DESC, id ASC): a row belongs on a
 * later page when it is strictly older, or has the same timestamp and a larger
 * id. The `source` component of the key is applied during the merge, since it
 * cannot be expressed inside a single table's WHERE clause.
 */
function uploadedKeyset(cursor: MediaCursor | null): Prisma.UploadedImageWhereInput {
  if (!cursor) return {}
  return {
    OR: [{ createdAt: { lt: cursor.ts } }, { createdAt: cursor.ts, id: { gt: cursor.id } }],
  }
}

function assignmentKeyset(cursor: MediaCursor | null): Prisma.ImageAssignmentWhereInput {
  if (!cursor) return {}
  return {
    OR: [{ assignedAt: { lt: cursor.ts } }, { assignedAt: cursor.ts, id: { gt: cursor.id } }],
  }
}

export async function findCategory(categoryId: string) {
  return prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true, name: true, appId: true, type: true },
  })
}

export async function findApp(appId: string) {
  return prisma.app.findUnique({ where: { id: appId }, select: { id: true, name: true } })
}

export async function findClassification(classificationId: string) {
  return prisma.classification.findUnique({
    where: { id: classificationId },
    select: { id: true, name: true, categoryId: true },
  })
}

export async function countLevelItems(scope: ResolvedScope): Promise<number> {
  const [uploads, assignments] = await Promise.all([
    prisma.uploadedImage.count({ where: uploadedWhere(scope) }),
    assignmentsApply(scope)
      ? prisma.imageAssignment.count({ where: { categoryId: scope.categoryId } })
      : Promise.resolve(0),
  ])
  return uploads + assignments
}

/**
 * One page of media, newest first. Fetches `limit + 1` rows from each table so
 * the merged window is provably complete, then merge-sorts and truncates.
 * Never loads the whole category (spec FR-005).
 */
export async function listMediaPage(
  scope: ResolvedScope,
  cursor: MediaCursor | null,
  limit: number,
): Promise<{ items: MediaItem[]; nextKey: OrderedRow | null }> {
  const take = limit + 1

  const [uploads, assignments] = await Promise.all([
    prisma.uploadedImage.findMany({
      where: { ...uploadedWhere(scope), ...uploadedKeyset(cursor) },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take,
    }),
    assignmentsApply(scope)
      ? prisma.imageAssignment.findMany({
          where: { categoryId: scope.categoryId, ...assignmentKeyset(cursor) },
          orderBy: [{ assignedAt: 'desc' }, { id: 'asc' }],
          take,
        })
      : Promise.resolve([]),
  ])

  const rows: OrderedRow[] = [
    ...uploads.map((u) => ({
      ts: u.createdAt,
      source: 'upload' as const,
      id: u.id,
      item: {
        source: 'upload' as const,
        id: u.id,
        imageUrl: u.storageUrl,
        thumbUrl: u.thumbUrl,
        title: null,
        isTopRated: u.isTopRated,
        classificationId: u.classificationId,
        createdAt: u.createdAt.toISOString(),
      },
    })),
    ...assignments.map((a) => ({
      ts: a.assignedAt,
      source: 'unsplash' as const,
      id: a.id,
      item: {
        source: 'unsplash' as const,
        id: a.id,
        imageUrl: a.imageUrl,
        thumbUrl: a.thumbUrl,
        title: a.photographerName,
        isTopRated: a.isTopRated,
        classificationId: null,
        createdAt: a.assignedAt.toISOString(),
      },
    })),
  ]

  rows.sort(compareMediaKeys)

  // Drop anything the cursor already covered — needed because the `source`
  // component of the ordering key cannot be applied in SQL.
  const windowed = cursor
    ? rows.filter((r) => compareMediaKeys(r, cursor) > 0)
    : rows

  const page = windowed.slice(0, limit)
  const hasMore = windowed.length > limit
  const last = page[page.length - 1]

  return {
    items: page.map((r) => r.item),
    nextKey: hasMore && last ? last : null,
  }
}

/** Sub-categories of a category, each with its media count, newest-created first. */
export async function listGroups(categoryId: string): Promise<GroupItem[]> {
  const classifications = await prisma.classification.findMany({
    where: { categoryId },
    orderBy: [{ createdAt: 'asc' }],
    include: { _count: { select: { uploadedImages: true } } },
  })

  return classifications.map((c) => ({
    kind: 'classification' as const,
    id: c.id,
    name: c.name,
    thumbnailUrl: c.thumbnailUrl,
    itemCount: c._count.uploadedImages,
  }))
}

/** Count of uploads in a classification category that belong to no sub-category. */
export async function countUnassigned(categoryId: string): Promise<number> {
  return prisma.uploadedImage.count({ where: { categoryId, classificationId: null } })
}

// ─── Selection resolution ────────────────────────────────────────────────────

export interface ResolvedSelection {
  /** Refs that exist and belong to the scope's app. */
  valid: MediaRef[]
  /** Refs that do not exist at all. */
  missing: MediaRef[]
  /** Refs that exist but belong to another app. */
  wrongApp: MediaRef[]
}

function partition(refs: MediaRef[]): { uploadIds: string[]; assignmentIds: string[] } {
  const uploadIds: string[] = []
  const assignmentIds: string[] = []
  for (const ref of refs) {
    if (ref.source === 'upload') uploadIds.push(ref.id)
    else assignmentIds.push(ref.id)
  }
  return { uploadIds, assignmentIds }
}

/**
 * Classifies an explicit list of refs against the ownership boundary. Rows
 * outside the scope's app are reported, never touched (spec FR-025).
 */
export async function resolveRefs(appId: string, refs: MediaRef[]): Promise<ResolvedSelection> {
  const { uploadIds, assignmentIds } = partition(refs)

  const [uploads, assignments] = await Promise.all([
    uploadIds.length
      ? prisma.uploadedImage.findMany({
          where: { id: { in: uploadIds } },
          select: { id: true, category: { select: { appId: true } } },
        })
      : Promise.resolve([]),
    assignmentIds.length
      ? prisma.imageAssignment.findMany({
          where: { id: { in: assignmentIds } },
          select: { id: true, category: { select: { appId: true } } },
        })
      : Promise.resolve([]),
  ])

  const ownerBySource = new Map<string, string>()
  for (const u of uploads) ownerBySource.set(`upload:${u.id}`, u.category.appId)
  for (const a of assignments) ownerBySource.set(`unsplash:${a.id}`, a.category.appId)

  const valid: MediaRef[] = []
  const missing: MediaRef[] = []
  const wrongApp: MediaRef[] = []

  for (const ref of refs) {
    const owner = ownerBySource.get(`${ref.source}:${ref.id}`)
    if (owner === undefined) missing.push(ref)
    else if (owner !== appId) wrongApp.push(ref)
    else valid.push(ref)
  }

  return { valid, missing, wrongApp }
}

/** Expands a whole-level selection into concrete refs, minus the exclusions. */
export async function resolveLevel(
  scope: ResolvedScope,
  exclude: MediaRef[],
): Promise<MediaRef[]> {
  const excluded = new Set(exclude.map((r) => `${r.source}:${r.id}`))

  const [uploads, assignments] = await Promise.all([
    prisma.uploadedImage.findMany({ where: uploadedWhere(scope), select: { id: true } }),
    assignmentsApply(scope)
      ? prisma.imageAssignment.findMany({
          where: { categoryId: scope.categoryId },
          select: { id: true },
        })
      : Promise.resolve([]),
  ])

  const refs: MediaRef[] = [
    ...uploads.map((u) => ({ source: 'upload' as const, id: u.id })),
    ...assignments.map((a) => ({ source: 'unsplash' as const, id: a.id })),
  ]

  return refs.filter((r) => !excluded.has(`${r.source}:${r.id}`))
}

// ─── Bulk delete ─────────────────────────────────────────────────────────────

/**
 * Deletes the given refs and, in the SAME transaction, writes one outbox row
 * per upload that owns a stored file. Writing the outbox after the commit would
 * reopen the crash window this design exists to close (spec FR-026a).
 *
 * Assigned stock images own no file and never produce an outbox row (FR-026c).
 */
export async function bulkDelete(refs: MediaRef[]): Promise<{ deleted: MediaRef[]; queuedFiles: number }> {
  if (refs.length === 0) return { deleted: [], queuedFiles: 0 }

  const { uploadIds, assignmentIds } = partition(refs)
  const provider = currentStorageProvider()

  return prisma.$transaction(async (tx) => {
    const uploads = uploadIds.length
      ? await tx.uploadedImage.findMany({
          where: { id: { in: uploadIds } },
          select: { id: true, storageUrl: true },
        })
      : []

    const outboxRows = uploads
      .map((u) => ({ id: u.id, storageKey: deriveStorageKey(u.storageUrl) }))
      .filter((r): r is { id: string; storageKey: string } => r.storageKey !== null)
      .map((r) => ({ storageKey: r.storageKey, provider, sourceMediaId: r.id }))

    if (outboxRows.length > 0) {
      await tx.pendingFileDeletion.createMany({ data: outboxRows })
    }

    if (uploadIds.length > 0) {
      await tx.uploadedImage.deleteMany({ where: { id: { in: uploadIds } } })
    }
    if (assignmentIds.length > 0) {
      await tx.imageAssignment.deleteMany({ where: { id: { in: assignmentIds } } })
    }

    return { deleted: refs, queuedFiles: outboxRows.length }
  })
}

// ─── Bulk update ─────────────────────────────────────────────────────────────

/**
 * Stock assignments are unique per (unsplashId, categoryId). Returns the ids of
 * refs whose photo already exists in the destination category, so the service
 * can skip and report them instead of failing the batch (spec FR-019c).
 */
export async function findAssignmentCollisions(
  assignmentIds: string[],
  destinationCategoryId: string,
): Promise<Set<string>> {
  if (assignmentIds.length === 0) return new Set()

  const moving = await prisma.imageAssignment.findMany({
    where: { id: { in: assignmentIds } },
    select: { id: true, unsplashId: true },
  })
  if (moving.length === 0) return new Set()

  const existing = await prisma.imageAssignment.findMany({
    where: {
      categoryId: destinationCategoryId,
      unsplashId: { in: moving.map((m) => m.unsplashId) },
    },
    select: { unsplashId: true },
  })

  const taken = new Set(existing.map((e) => e.unsplashId))
  return new Set(moving.filter((m) => taken.has(m.unsplashId)).map((m) => m.id))
}

export interface BulkUpdateData {
  categoryId?: string
  classificationId?: string | null
  isTopRated?: boolean
}

export async function bulkUpdate(refs: MediaRef[], data: BulkUpdateData): Promise<number> {
  if (refs.length === 0) return 0

  const { uploadIds, assignmentIds } = partition(refs)

  // The "unchecked" variants are the ones that accept scalar foreign keys,
  // which is what a category/sub-category move sets.
  const uploadData: Prisma.UploadedImageUncheckedUpdateManyInput = {}
  if (data.categoryId !== undefined) uploadData.categoryId = data.categoryId
  if (data.classificationId !== undefined) uploadData.classificationId = data.classificationId
  if (data.isTopRated !== undefined) uploadData.isTopRated = data.isTopRated

  // Assignments cannot carry a classification — the service filters those refs
  // out before calling, so only category and featured flag reach here.
  const assignmentData: Prisma.ImageAssignmentUncheckedUpdateManyInput = {}
  if (data.categoryId !== undefined) assignmentData.categoryId = data.categoryId
  if (data.isTopRated !== undefined) assignmentData.isTopRated = data.isTopRated

  return prisma.$transaction(async (tx) => {
    let affected = 0

    if (uploadIds.length > 0 && Object.keys(uploadData).length > 0) {
      const res = await tx.uploadedImage.updateMany({
        where: { id: { in: uploadIds } },
        data: uploadData,
      })
      affected += res.count
    }

    if (assignmentIds.length > 0 && Object.keys(assignmentData).length > 0) {
      const res = await tx.imageAssignment.updateMany({
        where: { id: { in: assignmentIds } },
        data: assignmentData,
      })
      affected += res.count
    }

    return affected
  })
}

// ─── File deletion outbox ────────────────────────────────────────────────────

export async function claimPendingDeletions(limit: number) {
  return prisma.pendingFileDeletion.findMany({
    where: { status: 'PENDING' },
    orderBy: { createdAt: 'asc' },
    take: limit,
  })
}

export async function markDeletionsDone(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  await prisma.pendingFileDeletion.updateMany({
    where: { id: { in: ids } },
    data: { status: 'DONE' },
  })
}

export async function recordDeletionFailure(
  ids: string[],
  message: string,
  maxAttempts: number,
): Promise<{ exhausted: number }> {
  if (ids.length === 0) return { exhausted: 0 }

  const truncated = message.slice(0, 500)

  await prisma.pendingFileDeletion.updateMany({
    where: { id: { in: ids } },
    data: { attempts: { increment: 1 }, lastError: truncated },
  })

  const exhausted = await prisma.pendingFileDeletion.updateMany({
    where: { id: { in: ids }, attempts: { gte: maxAttempts } },
    data: { status: 'FAILED' },
  })

  return { exhausted: exhausted.count }
}

export async function countDeletionsByStatus(): Promise<{
  pending: number
  failed: number
  oldestPendingAgeSeconds: number | null
}> {
  const [pending, failed, oldest] = await Promise.all([
    prisma.pendingFileDeletion.count({ where: { status: 'PENDING' } }),
    prisma.pendingFileDeletion.count({ where: { status: 'FAILED' } }),
    prisma.pendingFileDeletion.findFirst({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true },
    }),
  ])

  return {
    pending,
    failed,
    oldestPendingAgeSeconds: oldest
      ? Math.floor((Date.now() - oldest.createdAt.getTime()) / 1000)
      : null,
  }
}

export type { CategoryType }
