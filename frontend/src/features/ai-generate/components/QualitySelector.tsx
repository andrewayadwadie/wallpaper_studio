import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'

const QUALITY_OPTIONS = [
  { id: 'standard', descKey: 'standardDesc' },
  { id: 'high', descKey: 'highDesc' },
  { id: 'ultra', descKey: 'ultraHDDesc' },
] as const

interface QualitySelectorProps {
  value: string
  onChange: (quality: 'standard' | 'high' | 'ultra') => void
}

export function QualitySelector({ value, onChange }: QualitySelectorProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-white">
        {t('aiGenerate.quality.label')}
      </label>

      <div className="grid grid-cols-3 gap-2">
        {QUALITY_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id as 'standard' | 'high' | 'ultra')}
            className={cn(
              'py-2.5 px-3 rounded-lg border transition-colors text-center',
              value === option.id
                ? 'bg-brand-cyan/10 border-brand-cyan text-brand-cyan'
                : 'border-brand-border text-brand-muted hover:text-white hover:border-white/20',
            )}
          >
            <span className="block text-sm font-medium">
              {t(`aiGenerate.quality.${option.id}`)}
            </span>
            <span className="block text-xs mt-0.5 opacity-70">
              {t(`aiGenerate.quality.${option.descKey}`)}
            </span>
          </button>
        ))}
      </div>

      <p className="text-xs text-brand-muted">{t('aiGenerate.quality.note')}</p>
    </div>
  )
}
