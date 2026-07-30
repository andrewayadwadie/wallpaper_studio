import { AppError } from '../../shared/errors/AppError.js'
import { MediaSourceSchema, type MediaSource } from './media.schema.js'

/**
 * Keyset pagination cursor. The grid merges two tables, so the ordering key is
 * the triple (timestamp DESC, source ASC, id ASC) — `source` keeps the order
 * deterministic when an upload and an assignment share a timestamp.
 *
 * The encoding is opaque so it can change without breaking the API contract.
 */
export interface MediaCursor {
  ts: Date
  source: MediaSource
  id: string
}

export function encodeCursor(cursor: MediaCursor): string {
  const payload = JSON.stringify({
    ts: cursor.ts.toISOString(),
    source: cursor.source,
    id: cursor.id,
  })
  return Buffer.from(payload, 'utf8').toString('base64url')
}

export function decodeCursor(raw: string): MediaCursor {
  let parsed: unknown
  try {
    parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'))
  } catch {
    throw AppError.unprocessable('Invalid cursor', 'INVALID_CURSOR')
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw AppError.unprocessable('Invalid cursor', 'INVALID_CURSOR')
  }

  const candidate = parsed as Record<string, unknown>
  const source = MediaSourceSchema.safeParse(candidate['source'])
  const ts = typeof candidate['ts'] === 'string' ? new Date(candidate['ts']) : new Date(NaN)
  const id = candidate['id']

  if (!source.success || Number.isNaN(ts.getTime()) || typeof id !== 'string' || id.length === 0) {
    throw AppError.unprocessable('Invalid cursor', 'INVALID_CURSOR')
  }

  return { ts, source: source.data, id }
}

/**
 * Ordering comparator shared by the merge step and the page boundary check.
 * Returns < 0 when `a` sorts before `b` (i.e. `a` is newer).
 */
export function compareMediaKeys(
  a: { ts: Date; source: MediaSource; id: string },
  b: { ts: Date; source: MediaSource; id: string },
): number {
  const byTime = b.ts.getTime() - a.ts.getTime()
  if (byTime !== 0) return byTime
  if (a.source !== b.source) return a.source < b.source ? -1 : 1
  if (a.id === b.id) return 0
  return a.id < b.id ? -1 : 1
}

/** True when `key` sorts strictly after `cursor` — i.e. belongs on a later page. */
export function isAfterCursor(
  key: { ts: Date; source: MediaSource; id: string },
  cursor: MediaCursor,
): boolean {
  return compareMediaKeys(key, cursor) > 0
}
