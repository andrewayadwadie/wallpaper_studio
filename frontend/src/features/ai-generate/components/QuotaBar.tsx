import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { QuotaData } from '../api/aiApi'

interface QuotaBarProps {
  quota: QuotaData
}

export function QuotaBar({ quota }: QuotaBarProps) {
  const { t } = useTranslation()

  const percentage = (quota.used / quota.limit) * 100
  const barColor =
    quota.remaining === 0
      ? 'bg-red-500'
      : quota.remaining <= 10
        ? 'bg-yellow-500'
        : 'bg-brand-cyan'

  const countdown = useMemo(() => {
    const resetDate = new Date(quota.resetsAt)
    const now = new Date()
    const diff = resetDate.getTime() - now.getTime()
    if (diff <= 0) return null
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    return { hours, minutes }
  }, [quota.resetsAt])

  return (
    <div className="bg-brand-card rounded-lg border border-brand-border p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-brand-muted text-sm">{t('aiGenerate.quotaBar.title')}</p>
        {countdown && (
          <p className="text-xs text-brand-muted">
            {t('aiGenerate.quotaBar.resetsIn', { hours: countdown.hours, minutes: countdown.minutes })}
          </p>
        )}
      </div>

      <div className="w-full bg-brand-sidebar rounded-full h-2 overflow-hidden">
        <div
          className={`h-full transition-all ${barColor}`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>

      <p className="text-white text-sm mt-2">
        {quota.used}/{quota.limit}
      </p>
    </div>
  )
}
