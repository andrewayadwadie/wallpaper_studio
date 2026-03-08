import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'

interface SeedState {
  value: number | null
  locked: boolean
}

interface SeedControlProps {
  value: SeedState
  onChange: (value: SeedState) => void
}

export function SeedControl({ value, onChange }: SeedControlProps) {
  const { t } = useTranslation()

  function handleRandom() {
    onChange({ ...value, value: Math.floor(Math.random() * 1000000) })
  }

  function handleToggleLock() {
    onChange({ ...value, locked: !value.locked })
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-white">
        {t('aiGenerate.seed.label')}
      </label>

      <div className="flex gap-2">
        <input
          type="number"
          min={0}
          max={999999}
          value={value.value ?? ''}
          onChange={(e) => {
            const v = e.target.value === '' ? null : Number(e.target.value)
            onChange({ ...value, value: v })
          }}
          placeholder={t('aiGenerate.seed.inputPlaceholder')}
          className="flex-1 px-3 py-2 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50"
        />
        <button
          type="button"
          onClick={handleRandom}
          className="px-3 py-2 rounded-lg border border-brand-border text-brand-muted hover:text-white text-xs transition-colors"
        >
          {t('aiGenerate.seed.randomButton')}
        </button>
        <button
          type="button"
          onClick={handleToggleLock}
          className={cn(
            'px-3 py-2 rounded-lg border text-xs transition-colors',
            value.locked
              ? 'border-brand-cyan text-brand-cyan bg-brand-cyan/10'
              : 'border-brand-border text-brand-muted hover:text-white',
          )}
        >
          {t('aiGenerate.seed.lockButton')}
        </button>
      </div>

      {value.locked && (
        <p className="text-xs text-brand-cyan">{t('aiGenerate.seed.locked')}</p>
      )}

      <p className="text-xs text-brand-muted">{t('aiGenerate.seed.note')}</p>
    </div>
  )
}
