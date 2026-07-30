import { useInfiniteQuery } from '@tanstack/react-query'
import { getCategoryChildren } from '../api/media.api'
import type { ChildrenResponse, LevelScope } from '../api/media.schemas'

export const MEDIA_PAGE_SIZE = 60

export function childrenQueryKey(scope: LevelScope) {
  return ['media', 'children', scope.appId, scope.categoryId, scope.classificationId] as const
}

/**
 * Cursor-paginated level contents. Never requests the whole category — pages
 * arrive as the grid scrolls (spec FR-005).
 */
export function useCategoryChildren(scope: LevelScope | null, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: scope ? childrenQueryKey(scope) : ['media', 'children', 'idle'],
    enabled: enabled && scope !== null,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<ChildrenResponse> => {
      if (!scope) throw new Error('No level scope')
      return getCategoryChildren({ scope, cursor: pageParam, limit: MEDIA_PAGE_SIZE })
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 30_000,
  })
}
