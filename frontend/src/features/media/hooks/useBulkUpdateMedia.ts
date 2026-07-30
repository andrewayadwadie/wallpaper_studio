import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from '@/shared/store/useToastStore'
import { bulkUpdateMedia, type BulkChanges, type SelectionPayload } from '../api/media.api'
import type { BulkResult, LevelScope, MediaRef } from '../api/media.schemas'
import {
  batchRefs,
  invalidateAfterBulk,
  mergeResults,
  patchRefsInCache,
  restoreChildren,
  snapshotChildren,
  type ChildrenPages,
} from './useBulkMutationBase'

export interface BulkUpdateVariables {
  scope: LevelScope
  refs: MediaRef[] | null
  exclude: MediaRef[]
  changes: BulkChanges
}

export function useBulkUpdateMedia() {
  const client = useQueryClient()
  const { t } = useTranslation('media')

  return useMutation<BulkResult, unknown, BulkUpdateVariables, { snapshot?: ChildrenPages }>({
    mutationFn: async ({ scope, refs, exclude, changes }) => {
      if (refs === null) {
        const selection: SelectionPayload = { mode: 'level', scope, exclude }
        return bulkUpdateMedia({ scope, selection, changes })
      }

      const results: BulkResult[] = []
      for (const batch of batchRefs(refs)) {
        results.push(
          await bulkUpdateMedia({ scope, selection: { mode: 'ids', items: batch }, changes }),
        )
      }
      return mergeResults(results)
    },

    onMutate: async ({ scope, refs, changes }) => {
      await client.cancelQueries({ queryKey: ['media', 'children'] })
      const snapshot = snapshotChildren(client, scope)

      if (refs !== null) {
        patchRefsInCache(client, scope, refs, {
          ...(changes.isTopRated !== undefined ? { isTopRated: changes.isTopRated } : {}),
          ...(changes.classificationId !== undefined
            ? { classificationId: changes.classificationId }
            : {}),
          movedAway: changes.categoryId !== undefined && changes.categoryId !== scope.categoryId,
        })
      }

      return snapshot ? { snapshot } : {}
    },

    onError: (_error, { scope }, context) => {
      restoreChildren(client, scope, context?.snapshot)
    },

    onSuccess: (result, { scope }) => {
      if (result.failed.length === 0) {
        toast.success(t('bulk.edit.success', { count: result.affected }))
      } else {
        toast.info(
          t('bulk.edit.partial', { affected: result.affected, failed: result.failed.length }),
        )
      }
      void invalidateAfterBulk(client, scope)
    },
  })
}
