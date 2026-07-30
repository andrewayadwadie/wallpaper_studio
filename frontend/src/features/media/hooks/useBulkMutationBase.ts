import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import {
  BULK_BATCH_LIMIT,
  refKey,
  type BulkResult,
  type ChildrenResponse,
  type LevelScope,
  type MediaRef,
} from '../api/media.schemas'
import { childrenQueryKey } from './useCategoryChildren'

export type ChildrenPages = InfiniteData<ChildrenResponse, string | null>

/** Splits a listed selection so no single request exceeds the server's cap. */
export function batchRefs(refs: MediaRef[]): MediaRef[][] {
  const out: MediaRef[][] = []
  for (let i = 0; i < refs.length; i += BULK_BATCH_LIMIT) {
    out.push(refs.slice(i, i + BULK_BATCH_LIMIT))
  }
  return out
}

/** Folds several batch responses into the single outcome the user is shown. */
export function mergeResults(results: BulkResult[]): BulkResult {
  return results.reduce<BulkResult>(
    (acc, r) => ({
      attempted: acc.attempted + r.attempted,
      affected: acc.affected + r.affected,
      succeeded: [...acc.succeeded, ...r.succeeded],
      failed: [...acc.failed, ...r.failed],
    }),
    { attempted: 0, affected: 0, succeeded: [], failed: [] },
  )
}

export function snapshotChildren(client: QueryClient, scope: LevelScope): ChildrenPages | undefined {
  return client.getQueryData<ChildrenPages>(childrenQueryKey(scope))
}

export function restoreChildren(
  client: QueryClient,
  scope: LevelScope,
  snapshot: ChildrenPages | undefined,
): void {
  if (snapshot) client.setQueryData(childrenQueryKey(scope), snapshot)
}

/** Optimistically drops the given refs from every loaded page. */
export function removeRefsFromCache(
  client: QueryClient,
  scope: LevelScope,
  refs: MediaRef[],
): void {
  const removing = new Set(refs.map(refKey))

  client.setQueryData<ChildrenPages>(childrenQueryKey(scope), (current) => {
    if (!current) return current
    return {
      ...current,
      pages: current.pages.map((page) => {
        if (page.kind !== 'MEDIA') return page
        const items = page.items.filter((item) => !removing.has(refKey(item)))
        return {
          ...page,
          items,
          total: Math.max(0, page.total - (page.items.length - items.length)),
        }
      }),
    }
  })
}

/** Optimistically applies a field change to the given refs in every loaded page. */
export function patchRefsInCache(
  client: QueryClient,
  scope: LevelScope,
  refs: MediaRef[],
  changes: { classificationId?: string | null; isTopRated?: boolean; movedAway: boolean },
): void {
  const targeted = new Set(refs.map(refKey))

  client.setQueryData<ChildrenPages>(childrenQueryKey(scope), (current) => {
    if (!current) return current
    return {
      ...current,
      pages: current.pages.map((page) => {
        if (page.kind !== 'MEDIA') return page

        // A move to another category removes the items from this level.
        if (changes.movedAway) {
          const items = page.items.filter((item) => !targeted.has(refKey(item)))
          return {
            ...page,
            items,
            total: Math.max(0, page.total - (page.items.length - items.length)),
          }
        }

        return {
          ...page,
          items: page.items.map((item) =>
            targeted.has(refKey(item))
              ? {
                  ...item,
                  ...(changes.isTopRated !== undefined ? { isTopRated: changes.isTopRated } : {}),
                  ...(changes.classificationId !== undefined
                    ? { classificationId: changes.classificationId }
                    : {}),
                }
              : item,
          ),
        }
      }),
    }
  })
}

/** Refreshes the level itself plus the category list that shows item counts. */
export async function invalidateAfterBulk(
  client: QueryClient,
  scope: LevelScope,
): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: ['media', 'children'] }),
    client.invalidateQueries({ queryKey: ['categories'] }),
    client.invalidateQueries({ queryKey: ['images'] }),
    client.invalidateQueries({ queryKey: ['classifications', scope.categoryId] }),
  ])
}
