import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMediaSelectionStore } from '../store/useMediaSelectionStore'
import { refKey, type LevelScope, type MediaItem } from '../api/media.schemas'
import { useCategoryChildren } from '../hooks/useCategoryChildren'
import { MediaGridItem } from './MediaGridItem'
import { MediaPreviewDialog } from './MediaPreviewDialog'
import { GRID_CLASSES, MediaEmptyState, MediaErrorState, MediaGridSkeleton } from './MediaStates'

interface MediaGridProps {
  scope: LevelScope
  onLoadedKeysChange: (keys: string[]) => void
  onTotalChange: (total: number) => void
}

/**
 * The media grid for any level. Behaviour is identical everywhere — the same
 * component serves a category, a sub-category, and the unassigned bucket
 * (spec FR-032).
 */
export function MediaGrid({ scope, onLoadedKeysChange, onTotalChange }: MediaGridProps) {
  const { t } = useTranslation('media')
  const query = useCategoryChildren(scope, true)
  const [preview, setPreview] = useState<MediaItem | null>(null)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  const toggle = useMediaSelectionStore((s) => s.toggle)
  const selectRange = useMediaSelectionStore((s) => s.selectRange)
  const anchorKey = useMediaSelectionStore((s) => s.anchorKey)
  const selectionActive = useMediaSelectionStore(
    (s) => s.mode === 'level' || s.keys.size > 0,
  )

  const items = useMemo(() => {
    const pages = query.data?.pages ?? []
    const collected: MediaItem[] = []
    for (const page of pages) {
      if (page.kind === 'MEDIA') collected.push(...page.items)
    }
    return collected
  }, [query.data])

  const loadedKeys = useMemo(() => items.map(refKey), [items])
  const total = query.data?.pages[0]?.total ?? 0

  useEffect(() => {
    onLoadedKeysChange(loadedKeys)
  }, [loadedKeys, onLoadedKeysChange])

  useEffect(() => {
    onTotalChange(total)
  }, [total, onTotalChange])

  // Shift-range resolves against the loaded order, which lives in the query
  // cache rather than the store — the store keeps only the anchor.
  const handleActivate = useCallback(
    (key: string, shiftKey: boolean) => {
      if (shiftKey && anchorKey) {
        const from = loadedKeys.indexOf(anchorKey)
        const to = loadedKeys.indexOf(key)
        if (from !== -1 && to !== -1) {
          const [start, end] = from <= to ? [from, to] : [to, from]
          selectRange(loadedKeys.slice(start, end + 1))
          return
        }
        // Anchor was removed (e.g. by a delete) — fall back to a plain toggle.
      }
      toggle(key)
    },
    [anchorKey, loadedKeys, selectRange, toggle],
  )

  const { fetchNextPage, hasNextPage, isFetchingNextPage } = query

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !hasNextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) {
          void fetchNextPage()
        }
      },
      { rootMargin: '400px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  if (query.isPending) return <MediaGridSkeleton />
  if (query.isError) return <MediaErrorState onRetry={() => void query.refetch()} />
  if (items.length === 0) return <MediaEmptyState />

  return (
    <>
      <div className={GRID_CLASSES}>
        {items.map((item) => {
          const key = refKey(item)
          return (
            <MediaGridItem
              key={key}
              itemKey={key}
              item={item}
              onActivate={handleActivate}
              onPreview={setPreview}
              selectionActive={selectionActive}
              selectLabel={t('selection.selectItem')}
            />
          )
        })}
      </div>

      <div ref={sentinelRef} className="h-8" aria-hidden="true" />

      {isFetchingNextPage && (
        <div className="pt-3">
          <MediaGridSkeleton count={6} />
        </div>
      )}

      <MediaPreviewDialog item={preview} onClose={() => setPreview(null)} />
    </>
  )
}
