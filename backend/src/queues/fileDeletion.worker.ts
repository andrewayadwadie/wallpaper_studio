import { Worker } from 'bullmq'
import { redis } from '../shared/lib/redis.js'
import { env } from '../shared/config/env.js'
import { logger } from '../shared/utils/logger.js'
import { deleteObjects, type StorageProvider } from '../shared/services/storage.service.js'
import * as repo from '../modules/media/media.repository.js'
import { FILE_DELETION_QUEUE, enqueueFileDeletion, getQueueConnection } from './fileDeletion.queue.js'

/** Rows claimed per drain pass — one R2 DeleteObjects call handles up to 1000. */
const CLAIM_BATCH = 500

/** Redis key holding the count of retry exhaustions, for the health signal. */
export const ORPHAN_COUNTER_KEY = 'media:file-deletion:failed'

let worker: Worker | null = null
let sweepTimer: NodeJS.Timeout | null = null

/**
 * Drains the file-deletion outbox: claim PENDING rows, delete their objects,
 * mark DONE. A failure increments `attempts` and leaves the row PENDING for a
 * later pass; at FILE_DELETION_MAX_ATTEMPTS the row flips to FAILED and is
 * counted as an orphan. A failed file deletion never resurrects the deleted
 * media record (spec FR-026b).
 */
export async function drainPendingDeletions(): Promise<{ done: number; failed: number }> {
  const rows = await repo.claimPendingDeletions(CLAIM_BATCH)
  if (rows.length === 0) return { done: 0, failed: 0 }

  const byProvider = new Map<StorageProvider, typeof rows>()
  for (const row of rows) {
    const list = byProvider.get(row.provider) ?? []
    list.push(row)
    byProvider.set(row.provider, list)
  }

  let done = 0
  let failed = 0

  for (const [provider, group] of byProvider) {
    const ids = group.map((r) => r.id)
    try {
      await deleteObjects(
        group.map((r) => r.storageKey),
        provider,
      )
      await repo.markDeletionsDone(ids)
      done += ids.length
    } catch (err) {
      const message = (err as Error).message
      const { exhausted } = await repo.recordDeletionFailure(
        ids,
        message,
        env.FILE_DELETION_MAX_ATTEMPTS,
      )
      failed += ids.length

      logger.error(
        { module: 'fileDeletion', provider, count: ids.length, exhausted, error: message },
        'File deletion batch failed',
      )

      if (exhausted > 0) {
        // Counted signal so a growing backlog is visible without reading logs
        // (spec FR-038, SC-013).
        await redis.incrby(ORPHAN_COUNTER_KEY, exhausted)
        logger.error(
          { module: 'fileDeletion', provider, orphaned: exhausted },
          'File deletions exhausted retries and were recorded as orphans',
        )
      }
    }
  }

  return { done, failed }
}

export function startFileDeletionWorker(): void {
  if (worker) return

  worker = new Worker(
    FILE_DELETION_QUEUE,
    async () => {
      const result = await drainPendingDeletions()
      if (result.done > 0 || result.failed > 0) {
        logger.info({ module: 'fileDeletion', ...result }, 'File deletion pass complete')
      }
    },
    { connection: getQueueConnection(), concurrency: 1 },
  )

  worker.on('failed', (job, err) => {
    logger.error(
      { module: 'fileDeletion', jobId: job?.id, error: err.message },
      'File deletion job failed',
    )
  })

  // Re-enqueue stranded rows: covers a job lost between commit and enqueue, and
  // rows left PENDING by a transient provider outage.
  sweepTimer = setInterval(() => {
    void enqueueFileDeletion()
  }, env.FILE_DELETION_SWEEP_INTERVAL_MS)
  sweepTimer.unref()

  logger.info({ module: 'fileDeletion' }, 'File deletion worker started')
}

export async function stopFileDeletionWorker(): Promise<void> {
  if (sweepTimer) {
    clearInterval(sweepTimer)
    sweepTimer = null
  }
  if (worker) {
    await worker.close()
    worker = null
  }
}
