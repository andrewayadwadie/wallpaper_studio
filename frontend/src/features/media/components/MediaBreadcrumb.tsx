import { useTranslation } from 'react-i18next'
import { ChevronRight } from 'lucide-react'
import type { PathEntry } from '../store/useMediaSelectionStore'

interface MediaBreadcrumbProps {
  path: PathEntry[]
  onNavigate: (index: number) => void
}

/**
 * Rendered straight from the path stack, so it works at any depth without
 * assuming two levels (spec FR-029, FR-031). The separator flips automatically
 * in RTL because it is inside a `rtl:rotate-180` wrapper.
 */
export function MediaBreadcrumb({ path, onNavigate }: MediaBreadcrumbProps) {
  const { t } = useTranslation('media')

  const label = (entry: PathEntry): string =>
    entry.kind === 'unassigned' ? t('groups.unassigned') : (entry.name ?? '')

  return (
    <nav aria-label={t('nav.breadcrumb')} className="flex flex-wrap items-center gap-1 text-xs">
      {path.map((entry, index) => {
        const isLast = index === path.length - 1
        return (
          <span key={`${entry.kind}-${entry.id ?? index}`} className="flex items-center gap-1">
            {index > 0 && (
              <ChevronRight
                className="h-3 w-3 shrink-0 text-brand-muted rtl:rotate-180"
                aria-hidden="true"
              />
            )}
            {isLast ? (
              <span className="font-medium text-white" aria-current="page">
                {label(entry)}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate(index)}
                className="text-brand-muted transition-colors hover:text-brand-cyan"
              >
                {label(entry)}
              </button>
            )}
          </span>
        )
      })}
    </nav>
  )
}
