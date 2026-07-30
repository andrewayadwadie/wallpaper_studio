import { AppError } from '../../shared/errors/AppError.js'
import { logger } from '../../shared/utils/logger.js'
import { createAuditLog } from '../../shared/services/audit.service.js'
import { enqueueFileDeletion } from '../../queues/fileDeletion.queue.js'
import * as repo from './media.repository.js'
import { decodeCursor, encodeCursor } from './media.cursor.js'
import {
  BULK_BATCH_LIMIT,
  type BulkResult,
  type Changes,
  type ChildrenResponse,
  type Failure,
  type GroupItem,
  type LevelScope,
  type MediaRef,
  type Selection,
} from './media.schema.js'

/** Affected refs recorded in an audit row are capped so the payload stays bounded. */
const AUDIT_REF_CAP = 1000

interface ResolvedLevel extends repo.ResolvedScope {
  categoryName: string
  categoryType: 'IMAGES' | 'VIDEOS' | 'IMAGE_CLASSIFICATION'
  classificationName: string | null
}

/**
 * Resolves and authorizes app → category → classification. A category in
 * another app is reported as not found rather than forbidden, so the endpoint
 * never leaks which ids exist in other apps.
 */
export async function resolveScope(scope: LevelScope): Promise<ResolvedLevel> {
  const app = await repo.findApp(scope.appId)
  if (!app) throw AppError.notFound('App not found')

  const category = await repo.findCategory(scope.categoryId)
  if (!category || category.appId !== scope.appId) {
    throw AppError.notFound('Category not found')
  }

  const selector = scope.classificationId
  let classificationName: string | null = null

  if (selector === 'unassigned') {
    if (category.type !== 'IMAGE_CLASSIFICATION') {
      throw AppError.unprocessable(
        'The "unassigned" level exists only in a classification category',
        'INVALID_LEVEL',
      )
    }
  } else if (typeof selector === 'string') {
    const classification = await repo.findClassification(selector)
    if (!classification || classification.categoryId !== scope.categoryId) {
      throw AppError.notFound('Sub-category not found')
    }
    classificationName = classification.name
  }

  return {
    appId: scope.appId,
    categoryId: scope.categoryId,
    classificationId: selector,
    categoryName: category.name,
    categoryType: category.type,
    classificationName,
  }
}

/**
 * A level renders sub-groups only when it is the root of a classification
 * category. Everything else renders media. The client reads this from the
 * response rather than inferring it from path depth (spec FR-031a).
 */
function levelKind(level: ResolvedLevel): 'MEDIA' | 'GROUPS' {
  return level.categoryType === 'IMAGE_CLASSIFICATION' && level.classificationId === null
    ? 'GROUPS'
    : 'MEDIA'
}

export async function getChildren(
  scope: LevelScope,
  rawCursor: string | undefined,
  limit: number,
): Promise<ChildrenResponse> {
  const level = await resolveScope(scope)

  const summary = {
    id: level.categoryId,
    name: level.classificationName ?? level.categoryName,
    type: level.categoryType,
    classificationId:
      typeof level.classificationId === 'string' ? level.classificationId : null,
  }

  if (levelKind(level) === 'GROUPS') {
    const groups = await repo.listGroups(level.categoryId)
    const unassignedCount = await repo.countUnassigned(level.categoryId)

    const items: GroupItem[] = [...groups]
    // Hidden entirely when empty (spec FR-027b).
    if (unassignedCount > 0) {
      items.push({
        kind: 'unassigned',
        id: null,
        name: null,
        thumbnailUrl: null,
        itemCount: unassignedCount,
      })
    }

    return {
      kind: 'GROUPS',
      level: summary,
      total: items.reduce((sum, g) => sum + g.itemCount, 0),
      items,
      nextCursor: null,
    }
  }

  const cursor = rawCursor ? decodeCursor(rawCursor) : null
  const [{ items, nextKey }, total] = await Promise.all([
    repo.listMediaPage(level, cursor, limit),
    repo.countLevelItems(level),
  ])

  return {
    kind: 'MEDIA',
    level: summary,
    total,
    items,
    nextCursor: nextKey
      ? encodeCursor({ ts: nextKey.ts, source: nextKey.source, id: nextKey.id })
      : null,
  }
}

// ─── Selection resolution shared by both bulk operations ─────────────────────

interface PreparedSelection {
  refs: MediaRef[]
  failures: Failure[]
  attempted: number
}

async function prepareSelection(
  scope: LevelScope,
  selection: Selection,
  level: ResolvedLevel,
): Promise<PreparedSelection> {
  if (selection.mode === 'level') {
    const sameScope =
      selection.scope.appId === scope.appId &&
      selection.scope.categoryId === scope.categoryId &&
      selection.scope.classificationId === scope.classificationId
    if (!sameScope) {
      throw AppError.unprocessable(
        'Selection scope must match the request scope',
        'SCOPE_MISMATCH',
      )
    }

    const refs = await repo.resolveLevel(level, selection.exclude)
    return { refs, failures: [], attempted: refs.length }
  }

  const resolved = await repo.resolveRefs(scope.appId, selection.items)
  const failures: Failure[] = [
    ...resolved.missing.map((ref) => ({ ref, reason: 'NOT_FOUND' as const })),
    ...resolved.wrongApp.map((ref) => ({ ref, reason: 'WRONG_APP' as const })),
  ]

  return { refs: resolved.valid, failures, attempted: selection.items.length }
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

// ─── Bulk delete ─────────────────────────────────────────────────────────────

export async function bulkDelete(
  scope: LevelScope,
  selection: Selection,
  actorId: string,
): Promise<BulkResult> {
  const level = await resolveScope(scope)
  const { refs, failures, attempted } = await prepareSelection(scope, selection, level)

  const succeeded: MediaRef[] = []
  let queuedFiles = 0

  // A whole-level selection can exceed the per-request cap, so it is processed
  // in transactional batches and reported as one combined outcome (FR-021).
  for (const batch of chunk(refs, BULK_BATCH_LIMIT)) {
    const result = await repo.bulkDelete(batch)
    succeeded.push(...result.deleted)
    queuedFiles += result.queuedFiles
  }

  // Enqueued only after every transaction has committed — enqueueing earlier
  // could delete files for a transaction that then rolled back.
  //
  // Deliberately not awaited: the durable record is the outbox row, and the job
  // is only a nudge to drain it sooner. A slow or unavailable queue must never
  // hold the administrator's request open, and the sweep recovers regardless.
  if (queuedFiles > 0) {
    void enqueueFileDeletion()
  }

  const result: BulkResult = {
    attempted,
    affected: succeeded.length,
    succeeded,
    failed: failures,
  }

  await recordBulkOperation('BULK_DELETE_MEDIA', scope, selection, result, actorId, queuedFiles)
  return result
}

// ─── Bulk update ─────────────────────────────────────────────────────────────

export async function bulkUpdate(
  scope: LevelScope,
  selection: Selection,
  changes: Changes,
  actorId: string,
): Promise<BulkResult> {
  const level = await resolveScope(scope)

  // Destinations are validated before anything is written (spec FR-019b).
  const destinationCategoryId = changes.categoryId ?? scope.categoryId
  if (changes.categoryId !== undefined) {
    const destination = await repo.findCategory(changes.categoryId)
    if (!destination) throw AppError.notFound('Destination category not found')
    if (destination.appId !== scope.appId) {
      throw AppError.unprocessable(
        'Destination category belongs to a different app',
        'DESTINATION_OUT_OF_APP',
      )
    }
  }

  if (changes.classificationId !== undefined && changes.classificationId !== null) {
    const destination = await repo.findClassification(changes.classificationId)
    if (!destination) throw AppError.notFound('Destination sub-category not found')
    if (destination.categoryId !== destinationCategoryId) {
      throw AppError.unprocessable(
        'Destination sub-category does not belong to the destination category',
        'DESTINATION_MISMATCH',
      )
    }
  }

  const { refs, failures, attempted } = await prepareSelection(scope, selection, level)
  const allFailures: Failure[] = [...failures]

  let eligible = refs

  // Assignments cannot carry a classification — report, do not fail the batch.
  if (changes.classificationId !== undefined && changes.classificationId !== null) {
    const immutable = eligible.filter((r) => r.source === 'unsplash')
    for (const ref of immutable) allFailures.push({ ref, reason: 'IMMUTABLE_SOURCE' })
    eligible = eligible.filter((r) => r.source === 'upload')
  }

  // Skip stock images whose photo already exists in the destination (FR-019c/d).
  if (changes.categoryId !== undefined) {
    const assignmentIds = eligible.filter((r) => r.source === 'unsplash').map((r) => r.id)
    const collisions = await repo.findAssignmentCollisions(assignmentIds, changes.categoryId)
    if (collisions.size > 0) {
      for (const ref of eligible) {
        if (ref.source === 'unsplash' && collisions.has(ref.id)) {
          allFailures.push({ ref, reason: 'ALREADY_IN_DESTINATION' })
        }
      }
      eligible = eligible.filter((r) => !(r.source === 'unsplash' && collisions.has(r.id)))
    }
  }

  const data: repo.BulkUpdateData = {}
  if (changes.categoryId !== undefined) data.categoryId = changes.categoryId
  if (changes.classificationId !== undefined) data.classificationId = changes.classificationId
  if (changes.isTopRated !== undefined) data.isTopRated = changes.isTopRated

  let affected = 0
  for (const batch of chunk(eligible, BULK_BATCH_LIMIT)) {
    affected += await repo.bulkUpdate(batch, data)
  }

  const result: BulkResult = {
    attempted,
    affected,
    succeeded: eligible,
    failed: allFailures,
  }

  await recordBulkOperation('BULK_UPDATE_MEDIA', scope, selection, result, actorId, 0, changes)
  return result
}

// ─── Observability ───────────────────────────────────────────────────────────

async function recordBulkOperation(
  action: 'BULK_DELETE_MEDIA' | 'BULK_UPDATE_MEDIA',
  scope: LevelScope,
  selection: Selection,
  result: BulkResult,
  actorId: string,
  queuedFiles: number,
  changes?: Changes,
): Promise<void> {
  const refs = result.succeeded.slice(0, AUDIT_REF_CAP)

  logger.info(
    {
      module: 'media',
      action,
      actorId,
      appId: scope.appId,
      categoryId: scope.categoryId,
      classificationId: scope.classificationId,
      mode: selection.mode,
      attempted: result.attempted,
      affected: result.affected,
      failed: result.failed.length,
      queuedFiles,
    },
    'Bulk media operation completed',
  )

  await createAuditLog(actorId, action, 'media_bulk', scope.categoryId, {
    scope: {
      appId: scope.appId,
      categoryId: scope.categoryId,
      classificationId: scope.classificationId,
    },
    mode: selection.mode,
    attempted: result.attempted,
    affected: result.affected,
    failed: result.failed.length,
    refs,
    refsTruncated: result.succeeded.length > AUDIT_REF_CAP,
    ...(changes ? { changes } : {}),
  })
}
