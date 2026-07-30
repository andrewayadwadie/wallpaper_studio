import { api } from '@/shared/lib/axios'
import {
  BulkResultSchema,
  ChildrenResponseSchema,
  envelopeOf,
  type BulkResult,
  type ChildrenResponse,
  type LevelScope,
  type MediaRef,
} from './media.schemas'

/** Selection payload — either an explicit list or the whole level minus exclusions. */
export type SelectionPayload =
  | { mode: 'ids'; items: MediaRef[] }
  | { mode: 'level'; scope: LevelScope; exclude: MediaRef[] }

export interface BulkChanges {
  categoryId?: string
  classificationId?: string | null
  isTopRated?: boolean
}

const ChildrenEnvelope = envelopeOf(ChildrenResponseSchema)
const BulkEnvelope = envelopeOf(BulkResultSchema)

export async function getCategoryChildren(params: {
  scope: LevelScope
  cursor?: string | null
  limit?: number
}): Promise<ChildrenResponse> {
  const { scope, cursor, limit = 60 } = params

  const query: Record<string, string> = { limit: String(limit) }
  if (scope.classificationId !== null) query['classificationId'] = scope.classificationId
  if (cursor) query['cursor'] = cursor

  const res = await api.get(
    `/api/v1/apps/${scope.appId}/categories/${scope.categoryId}/children`,
    { params: query },
  )

  return ChildrenEnvelope.parse(res.data).data
}

export async function bulkDeleteMedia(params: {
  scope: LevelScope
  selection: SelectionPayload
}): Promise<BulkResult> {
  const res = await api.post('/api/v1/media/bulk-delete', params)
  return BulkEnvelope.parse(res.data).data
}

export async function bulkUpdateMedia(params: {
  scope: LevelScope
  selection: SelectionPayload
  changes: BulkChanges
}): Promise<BulkResult> {
  const res = await api.patch('/api/v1/media/bulk-update', params)
  return BulkEnvelope.parse(res.data).data
}
