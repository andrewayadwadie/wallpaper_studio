import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'

const BATCH_OPTIONS = [1, 2, 4, 8] as const

interface BatchSelectorProps {
  value: number
  onChange: (count: number) => void
  remaining?: number
}

export function BatchSelector({ value, onChange, remaining }: BatchSelectorProps) {
  const { t } = useTranslation()
  const insufficientCredits = remaining !== undefined && value > remaining

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-white">
        {t('aiGenerate.batch.label')}
      </label>

      <div className="flex gap-2">
        {BATCH_OPTIONS.map((count) => (
          <button
            key={count}
            type="button"
            onClick={() => onChange(count)}
            className={cn(
              'flex-1 py-2 rounded-lg text-sm font-medium border transition-colors',
              value === count
                ? 'bg-brand-cyan/10 border-brand-cyan text-brand-cyan'
                : 'border-brand-border text-brand-muted hover:text-white hover:border-white/20',
            )}
          >
            {count}
          </button>
        ))}
      </div>

      <p className="text-xs text-brand-muted">
        {t('aiGenerate.batch.creditCost', { count: value })}
      </p>

      {insufficientCredits && (
        <p className="text-xs text-red-400">
          {t('aiGenerate.batch.insufficientCredits', { need: value, have: remaining })}
        </p>
      )}
    </div>
  )
}
