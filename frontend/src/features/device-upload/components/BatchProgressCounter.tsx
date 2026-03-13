import { useTranslation } from 'react-i18next'

interface BatchProgressCounterProps {
  uploadingCount: number
  completedCount: number
  total: number
}

export function BatchProgressCounter({ uploadingCount, completedCount, total }: BatchProgressCounterProps) {
  const { t } = useTranslation()

  if (uploadingCount === 0 && completedCount === 0) return null

  return (
    <div aria-live="polite" className="flex items-center gap-3 text-sm text-brand-muted">
      {uploadingCount > 0 && (
        <span>{t('upload.batch.uploading', { active: uploadingCount })}</span>
      )}
      <span>{t('upload.batch.counter', { completed: completedCount, total })}</span>
    </div>
  )
}
