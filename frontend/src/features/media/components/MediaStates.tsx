import { useTranslation } from 'react-i18next'
import { AlertTriangle, ImagePlus } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'

const GRID_CLASSES = 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'

export function MediaGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className={GRID_CLASSES} aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="aspect-[9/16] animate-pulse rounded-lg border border-white/10 bg-white/5"
        />
      ))}
    </div>
  )
}

export function MediaEmptyState({ onUpload }: { onUpload?: () => void }) {
  const { t } = useTranslation('media')

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="rounded-full border border-white/10 bg-white/5 p-4">
        <ImagePlus className="h-7 w-7 text-brand-muted" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-white">{t('empty.title')}</p>
      <p className="max-w-sm text-xs text-brand-muted">{t('empty.description')}</p>
      {onUpload && (
        <Button size="sm" onClick={onUpload}>
          {t('empty.action')}
        </Button>
      )}
    </div>
  )
}

export function MediaErrorState({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation('media')

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="rounded-full border border-red-500/30 bg-red-500/10 p-4">
        <AlertTriangle className="h-7 w-7 text-red-400" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-white">{t('error.title')}</p>
      <Button size="sm" variant="outline" onClick={onRetry}>
        {t('error.retry')}
      </Button>
    </div>
  )
}

export { GRID_CLASSES }
