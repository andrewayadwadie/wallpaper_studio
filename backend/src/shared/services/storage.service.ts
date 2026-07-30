import fs from 'fs'
import path from 'path'
import { DeleteObjectsCommand } from '@aws-sdk/client-s3'
import { r2Client } from '../lib/r2.js'
import { env } from '../config/env.js'
import { logger } from '../utils/logger.js'

export type StorageProvider = 'R2' | 'LOCAL'

/** R2's DeleteObjects accepts at most 1000 keys per call. */
const R2_DELETE_CHUNK = 1000

/**
 * `uploaded_images` stores only the public URL, not the object key. The uploader
 * builds that URL as `${R2_PUBLIC_URL}/${key}` (or `/uploads/${file}` locally),
 * so the inverse is exact. The derived key is persisted on the outbox row at
 * delete time so a later change to R2_PUBLIC_URL cannot strand queued deletions.
 *
 * Returns null when the URL does not belong to our storage (e.g. a remote stock
 * image URL) — such rows never produce a deletion job.
 */
export function deriveStorageKey(storageUrl: string): string | null {
  if (!storageUrl) return null

  if (storageUrl.startsWith('/uploads/')) {
    return storageUrl.slice('/uploads/'.length) || null
  }

  const publicBase = env.R2_PUBLIC_URL.replace(/\/$/, '')
  if (publicBase && storageUrl.startsWith(`${publicBase}/`)) {
    return storageUrl.slice(publicBase.length + 1) || null
  }

  return null
}

export function currentStorageProvider(): StorageProvider {
  return env.STORAGE_PROVIDER === 'local' ? 'LOCAL' : 'R2'
}

/**
 * Deletes stored objects. A key that is already gone counts as success — the
 * file was reclaimed by an earlier attempt.
 *
 * Throws on a provider-level failure so the caller can retry the batch.
 */
export async function deleteObjects(keys: string[], provider: StorageProvider): Promise<void> {
  if (keys.length === 0) return

  if (provider === 'LOCAL') {
    const dir = path.resolve(env.UPLOAD_DIR)
    await Promise.all(
      keys.map(async (key) => {
        try {
          await fs.promises.unlink(path.join(dir, key))
        } catch (err) {
          const code = (err as NodeJS.ErrnoException).code
          if (code !== 'ENOENT') throw err
        }
      }),
    )
    logger.info({ module: 'storage', count: keys.length, provider }, 'Local files deleted')
    return
  }

  for (let i = 0; i < keys.length; i += R2_DELETE_CHUNK) {
    const chunk = keys.slice(i, i + R2_DELETE_CHUNK)
    const result = await r2Client.send(
      new DeleteObjectsCommand({
        Bucket: env.R2_BUCKET_NAME,
        Delete: { Objects: chunk.map((Key) => ({ Key })), Quiet: true },
      }),
    )

    if (result.Errors && result.Errors.length > 0) {
      const first = result.Errors[0]
      throw new Error(
        `R2 delete failed for ${result.Errors.length} object(s): ${first?.Key ?? 'unknown'} — ${first?.Message ?? 'unknown error'}`,
      )
    }
  }

  logger.info({ module: 'storage', count: keys.length, provider }, 'R2 objects deleted')
}
