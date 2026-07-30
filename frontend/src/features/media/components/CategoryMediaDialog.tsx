import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/shared/components/ui/dialog'
import { Button } from '@/shared/components/ui/button'
import { useMediaSelectionStore, type PathEntry } from '../store/useMediaSelectionStore'
import { useCategoryChildren } from '../hooks/useCategoryChildren'
import { useBulkDeleteMedia } from '../hooks/useBulkDeleteMedia'
import { useBulkUpdateMedia } from '../hooks/useBulkUpdateMedia'
import type { BulkChanges } from '../api/media.api'
import type { GroupItem, LevelScope } from '../api/media.schemas'
import { MediaBreadcrumb } from './MediaBreadcrumb'
import { MediaGrid } from './MediaGrid'
import { SubCategoryGrid } from './SubCategoryGrid'
import { SelectionToolbar } from './SelectionToolbar'
import { BulkActionsBar } from './BulkActionsBar'
import { BulkDeleteConfirmDialog } from './BulkDeleteConfirmDialog'
import { BulkEditSheet } from './BulkEditSheet'
import { MediaErrorState, MediaGridSkeleton } from './MediaStates'

interface CategoryMediaDialogProps {
  open: boolean
  appId: string
  appName: string
  categoryId: string
  categoryName: string
  onOpenChange: (open: boolean) => void
}

/**
 * The shell: breadcrumb, back control, level routing, and the sticky footer.
 * Navigation is driven by a path stack of arbitrary depth — nothing here
 * assumes how deeply content nests (spec FR-031).
 */
export function CategoryMediaDialog({
  open,
  appId,
  appName,
  categoryId,
  categoryName,
  onOpenChange,
}: CategoryMediaDialogProps) {
  const { t } = useTranslation('media')

  const path = useMediaSelectionStore((s) => s.path)
  const setPath = useMediaSelectionStore((s) => s.setPath)
  const pushPath = useMediaSelectionStore((s) => s.pushPath)
  const popPath = useMediaSelectionStore((s) => s.popPath)
  const truncatePath = useMediaSelectionStore((s) => s.truncatePath)
  const clear = useMediaSelectionStore((s) => s.clear)
  const setLevelTotal = useMediaSelectionStore((s) => s.setLevelTotal)
  const selectedCount = useMediaSelectionStore((s) => s.selectedCount())
  const mode = useMediaSelectionStore((s) => s.mode)
  const listedRefs = useMediaSelectionStore((s) => s.listedRefs)
  const excludedRefs = useMediaSelectionStore((s) => s.excludedRefs)

  const [loadedKeys, setLoadedKeys] = useState<string[]>([])
  const [levelTotal, setLocalTotal] = useState(0)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)

  const bulkDelete = useBulkDeleteMedia()
  const bulkUpdate = useBulkUpdateMedia()

  // Seed the path when the dialog opens; reset everything when it closes.
  useEffect(() => {
    if (!open) {
      setPath([])
      setLoadedKeys([])
      setLocalTotal(0)
      return
    }
    const rootScope: LevelScope = { appId, categoryId, classificationId: null }
    setPath([
      { kind: 'app', id: appId, name: appName, scope: rootScope },
      { kind: 'category', id: categoryId, name: categoryName, scope: rootScope },
    ])
  }, [open, appId, appName, categoryId, categoryName, setPath])

  const current = path.length > 0 ? path[path.length - 1] : undefined
  const scope = current?.scope ?? null

  const query = useCategoryChildren(scope, open && scope !== null)
  const firstPage = query.data?.pages[0]
  const kind = firstPage?.kind ?? null

  const groups = useMemo<GroupItem[]>(() => {
    if (!firstPage || firstPage.kind !== 'GROUPS') return []
    return firstPage.items
  }, [firstPage])

  const handleTotalChange = useCallback(
    (total: number) => {
      setLocalTotal(total)
      setLevelTotal(total)
    },
    [setLevelTotal],
  )

  const handleLoadedKeysChange = useCallback((keys: string[]) => setLoadedKeys(keys), [])

  const openGroup = (group: GroupItem) => {
    if (!scope) return
    const entry: PathEntry =
      group.kind === 'unassigned'
        ? {
            kind: 'unassigned',
            id: null,
            name: null,
            scope: { appId, categoryId: scope.categoryId, classificationId: 'unassigned' },
          }
        : {
            kind: 'classification',
            id: group.id,
            name: group.name,
            scope: { appId, categoryId: scope.categoryId, classificationId: group.id },
          }
    pushPath(entry)
  }

  const runDelete = () => {
    if (!scope) return
    bulkDelete.mutate(
      {
        scope,
        refs: mode === 'level' ? null : listedRefs(),
        exclude: mode === 'level' ? excludedRefs() : [],
      },
      {
        onSuccess: () => {
          setConfirmOpen(false)
          clear()
        },
      },
    )
  }

  const runUpdate = (changes: BulkChanges) => {
    if (!scope) return
    bulkUpdate.mutate(
      {
        scope,
        refs: mode === 'level' ? null : listedRefs(),
        exclude: mode === 'level' ? excludedRefs() : [],
        changes,
      },
      {
        onSuccess: () => {
          setEditOpen(false)
          clear()
        },
      },
    )
  }

  const isBusy = bulkDelete.isPending || bulkUpdate.isPending
  // The app entry is context only — the category is the first navigable level.
  const canGoBack = path.length > 2

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[90vh] max-h-[90vh] w-[90vw] max-w-[90vw] flex-col gap-0 overflow-hidden border-white/10 bg-brand-card p-0">
        <header className="shrink-0 space-y-2 border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            {canGoBack && (
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-brand-muted"
                onClick={popPath}
                aria-label={t('nav.back')}
              >
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            )}
            <DialogTitle className="text-start text-sm font-semibold text-white">
              {current?.kind === 'unassigned' ? t('groups.unassigned') : (current?.name ?? '')}
            </DialogTitle>
            <span className="text-xs text-brand-muted">
              {t('header.itemCount', { count: levelTotal })}
            </span>
          </div>

          <MediaBreadcrumb path={path} onNavigate={truncatePath} />

          {kind === 'MEDIA' && (
            <SelectionToolbar loadedKeys={loadedKeys} levelTotal={levelTotal} />
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {!scope || query.isPending ? (
            <MediaGridSkeleton />
          ) : query.isError ? (
            <MediaErrorState onRetry={() => void query.refetch()} />
          ) : kind === 'GROUPS' ? (
            <SubCategoryGrid groups={groups} onOpen={openGroup} />
          ) : (
            <MediaGrid
              scope={scope}
              onLoadedKeysChange={handleLoadedKeysChange}
              onTotalChange={handleTotalChange}
            />
          )}
        </div>

        <footer className="shrink-0 border-t border-white/10 px-4 py-3">
          <BulkActionsBar
            selectedCount={kind === 'MEDIA' ? selectedCount : 0}
            isBusy={isBusy}
            onDelete={() => setConfirmOpen(true)}
            onEdit={() => setEditOpen(true)}
            onClear={clear}
          />
        </footer>
      </DialogContent>

      <BulkDeleteConfirmDialog
        open={confirmOpen}
        count={selectedCount}
        isLoading={bulkDelete.isPending}
        onOpenChange={setConfirmOpen}
        onConfirm={runDelete}
      />

      <BulkEditSheet
        open={editOpen}
        appId={appId}
        currentCategoryId={scope?.categoryId ?? categoryId}
        selectedCount={selectedCount}
        isLoading={bulkUpdate.isPending}
        onOpenChange={setEditOpen}
        onSubmit={runUpdate}
      />
    </Dialog>
  )
}
