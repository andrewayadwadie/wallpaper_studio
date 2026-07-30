import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import { useMediaSelectionStore } from '../store/useMediaSelectionStore'

interface SelectionToolbarProps {
  loadedKeys: string[]
  levelTotal: number
}

type MasterState = 'none' | 'partial' | 'all'

/**
 * Tri-state master control plus the live counter. The master control acts on
 * loaded items only; extending to every item at the level is a separate,
 * explicit action so the counter is never misleading (spec FR-011, FR-011a).
 */
export function SelectionToolbar({ loadedKeys, levelTotal }: SelectionToolbarProps) {
  const { t } = useTranslation('media')

  const mode = useMediaSelectionStore((s) => s.mode)
  const selectedCount = useMediaSelectionStore((s) => s.selectedCount())
  const selectAllLoaded = useMediaSelectionStore((s) => s.selectAllLoaded)
  const deselectAllLoaded = useMediaSelectionStore((s) => s.deselectAllLoaded)
  const selectWholeLevel = useMediaSelectionStore((s) => s.selectWholeLevel)
  const isSelected = useMediaSelectionStore((s) => s.isSelected)

  const loadedSelected = loadedKeys.filter(isSelected).length
  const master: MasterState =
    loadedSelected === 0 ? 'none' : loadedSelected === loadedKeys.length ? 'all' : 'partial'

  const wholeLevelSelected = mode === 'level'
  const canOfferWholeLevel =
    !wholeLevelSelected && selectedCount > 0 && levelTotal > loadedKeys.length

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        onClick={() => (master === 'all' ? deselectAllLoaded(loadedKeys) : selectAllLoaded(loadedKeys))}
        aria-label={master === 'all' ? t('selection.deselectAll') : t('selection.selectAll')}
      >
        <span
          aria-hidden="true"
          className={`me-2 inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border text-[10px] leading-none ${
            master === 'none'
              ? 'border-white/40'
              : 'border-brand-cyan bg-brand-cyan text-brand-bg'
          }`}
        >
          {master === 'all' ? '✓' : master === 'partial' ? '–' : ''}
        </span>
        {master === 'all' ? t('selection.deselectAll') : t('selection.selectAll')}
      </Button>

      <span className="text-xs text-brand-muted" aria-live="polite">
        {t('selection.counter', { count: selectedCount, total: levelTotal })}
      </span>

      {canOfferWholeLevel && (
        <Button size="sm" variant="ghost" className="text-brand-cyan" onClick={selectWholeLevel}>
          {t('selection.selectWholeLevel', { count: levelTotal })}
        </Button>
      )}

      {wholeLevelSelected && (
        <span className="rounded border border-brand-cyan/40 bg-brand-cyan/10 px-2 py-0.5 text-[11px] text-brand-cyan">
          {t('selection.wholeLevelActive')}
        </span>
      )}
    </div>
  )
}
