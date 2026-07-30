import { useTranslation } from 'react-i18next'
import { Pencil, Trash2, X } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'

interface BulkActionsBarProps {
  selectedCount: number
  isBusy: boolean
  onDelete: () => void
  onEdit: () => void
  onClear: () => void
}

/**
 * Appears only while a selection exists (spec FR-016). Animated entry so the
 * footer change is noticed without a layout jump.
 */
export function BulkActionsBar({
  selectedCount,
  isBusy,
  onDelete,
  onEdit,
  onClear,
}: BulkActionsBarProps) {
  const { t } = useTranslation('media')

  if (selectedCount === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-brand-cyan/30 bg-brand-cyan/5 px-3 py-2 duration-200 animate-in fade-in slide-in-from-bottom-2">
      <span className="text-xs font-medium text-white">
        {t('bulk.selectedCount', { count: selectedCount })}
      </span>

      <div className="ms-auto flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={onEdit} disabled={isBusy}>
          <Pencil className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {t('bulk.edit.action')}
        </Button>

        <Button
          size="sm"
          variant="outline"
          onClick={onDelete}
          disabled={isBusy}
          className="border-red-500/40 text-red-300 hover:bg-red-500/10"
        >
          <Trash2 className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {t('bulk.delete.action')}
        </Button>

        <Button size="sm" variant="ghost" onClick={onClear} disabled={isBusy}>
          <X className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {t('bulk.clear')}
        </Button>
      </div>
    </div>
  )
}
