import { Queue } from 'bullmq'
import Redis from 'ioredis'
import { env } from '../shared/config/env.js'
import { logger } from '../shared/utils/logger.js'

export const FILE_DELETION_QUEUE = 'file-deletion'

/** Single recurring job name — the payload lives in the outbox table, not the job. */
export const DRAIN_JOB = 'drain-pending'

let queue: Queue | null = null
let connection: Redis | null = null

/**
 * BullMQ needs its own connection: its blocking commands require
 * `maxRetriesPerRequest: null`, which the shared cache/rate-limit client
 * deliberately does not use. Sharing one client would also let a blocking
 * worker command stall rate-limit lookups.
 */
export function getQueueConnection(): Redis {
  if (!connection) {
    connection = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    })
    connection.on('error', (err: Error) =>
      logger.error({ module: 'fileDeletion', error: err.message }, 'Queue Redis error'),
    )
  }
  return connection
}

export function getFileDeletionQueue(): Queue {
  if (!queue) {
    queue = new Queue(FILE_DELETION_QUEUE, {
      connection: getQueueConnection(),
      defaultJobOptions: {
        attempts: env.FILE_DELETION_MAX_ATTEMPTS,
        backoff: { type: 'exponential', delay: 2_000 },
        removeOnComplete: 100,
        removeOnFail: 500,
      },
    })
  }
  return queue
}

/**
 * Signals the worker that new outbox rows exist. The job carries no payload:
 * the durable record is the `pending_file_deletions` row written inside the
 * delete transaction, so a lost job costs a delay, never a lost deletion
 * (spec FR-026a).
 */
export async function enqueueFileDeletion(): Promise<void> {
  try {
    await getFileDeletionQueue().add(DRAIN_JOB, {})
  } catch (err) {
    // Non-fatal: the sweep will pick the rows up.
    logger.warn(
      { module: 'fileDeletion', error: (err as Error).message },
      'Failed to enqueue file-deletion job; sweep will recover',
    )
  }
}

export async function closeFileDeletionQueue(): Promise<void> {
  if (queue) {
    await queue.close()
    queue = null
  }
  if (connection) {
    await connection.quit()
    connection = null
  }
}
