import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from '@/shared/store/useToastStore'
import { bulkDeleteMedia, type SelectionPayload } from '../api/media.api'
import type { BulkResult, LevelScope, MediaRef } from '../api/media.schemas'
import {
  batchRefs,
  invalidateAfterBulk,
  mergeResults,
  removeRefsFromCache,
  restoreChildren,
  snapshotChildren,
  type ChildrenPages,
} from './useBulkMutationBase'

export interface BulkDeleteVariables {
  scope: LevelScope
  /** Explicit refs, or null when the whole level is selected. */
  refs: MediaRef[] | null
  /** Exclusions, only meaningful for a whole-level selection. */
  exclude: MediaRef[]
}

export function useBulkDeleteMedia() {
  const client = useQueryClient()
  const { t } = useTranslation('media')

  return useMutation<BulkResult, unknown, BulkDeleteVariables, { snapshot?: ChildrenPages }>({
    mutationFn: async ({ scope, refs, exclude }) => {
      // A whole-level delete is one request no matter how large the level is
      // (spec SC-008); a listed selection is split at the server's cap.
      if (refs === null) {
        const selection: SelectionPayload = { mode: 'level', scope, exclude }
        return bulkDeleteMedia({ scope, selection })
      }

      const results: BulkResult[] = []
      for (const batch of batchRefs(refs)) {
        results.push(await bulkDeleteMedia({ scope, selection: { mode: 'ids', items: batch } }))
      }
      return mergeResults(results)
    },

    onMutate: async ({ scope, refs }) => {
      await client.cancelQueries({ queryKey: ['media', 'children'] })
      const snapshot = snapshotChildren(client, scope)
      // Only a listed selection can be removed optimistically — a whole-level
      // delete has no concrete ids to drop until the server answers.
      if (refs !== null) removeRefsFromCache(client, scope, refs)
      return snapshot ? { snapshot } : {}
    },

    onError: (_error, { scope }, context) => {
      restoreChildren(client, scope, context?.snapshot)
      // The global mutation handler shows the error toast.
    },

    onSuccess: (result, { scope }) => {
      if (result.failed.length === 0) {
        toast.success(t('bulk.delete.success', { count: result.affected }))
      } else {
        toast.info(
          t('bulk.delete.partial', { affected: result.affected, failed: result.failed.length }),
        )
      }
      void invalidateAfterBulk(client, scope)
    },
  })
}
