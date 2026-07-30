import { useTranslation } from 'react-i18next'
import { FolderOpen, Layers } from 'lucide-react'
import type { GroupItem } from '../api/media.schemas'

interface SubCategoryGridProps {
  groups: GroupItem[]
  onOpen: (group: GroupItem) => void
}

/**
 * Cards for a level that groups media. The virtual "Unassigned" entry appears
 * alongside real sub-categories and is styled distinctly; the server omits it
 * entirely when empty (spec FR-027a/b).
 */
export function SubCategoryGrid({ groups, onOpen }: SubCategoryGridProps) {
  const { t } = useTranslation('media')

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {groups.map((group) => {
        const isUnassigned = group.kind === 'unassigned'
        return (
          <button
            key={isUnassigned ? 'unassigned' : (group.id ?? '')}
            type="button"
            onClick={() => onOpen(group)}
            className={`group overflow-hidden rounded-lg border text-start transition-colors hover:border-brand-cyan/60 ${
              isUnassigned
                ? 'border-dashed border-white/25 bg-white/[0.03]'
                : 'border-white/10 bg-brand-sidebar'
            }`}
          >
            <div className="relative aspect-[4/3] bg-black/30">
              {group.thumbnailUrl ? (
                <img
                  src={group.thumbnailUrl}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-brand-muted">
                  {isUnassigned ? (
                    <FolderOpen className="h-7 w-7" aria-hidden="true" />
                  ) : (
                    <Layers className="h-7 w-7" aria-hidden="true" />
                  )}
                </div>
              )}
            </div>
            <div className="p-2.5">
              <p className="truncate text-sm font-medium text-white">
                {isUnassigned ? t('groups.unassigned') : group.name}
              </p>
              <p className="mt-0.5 text-xs text-brand-muted">
                {t('groups.itemCount', { count: group.itemCount })}
              </p>
            </div>
          </button>
        )
      })}
    </div>
  )
}
