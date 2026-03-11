import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'

const AUDIENCES = [
  'general',
  'kids',
  'teens',
  'professional',
  'premium',
  'gaming',
  'nature',
  'art',
  'abstract',
] as const

interface AudienceSelectorProps {
  value: string
  onChange: (audience: string) => void
}

export function AudienceSelector({ value, onChange }: AudienceSelectorProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-white">
        {t('aiGenerate.audience.label')}
      </label>

      <div className="flex flex-wrap gap-2">
        {AUDIENCES.map((audience) => (
          <button
            key={audience}
            type="button"
            onClick={() => onChange(audience)}
            className={cn(
              'px-3 py-1.5 rounded-full text-sm border transition-colors',
              value === audience
                ? 'bg-brand-cyan/10 border-brand-cyan text-brand-cyan'
                : 'border-brand-border text-brand-muted hover:text-white hover:border-white/20',
            )}
          >
            {t(`aiGenerate.audience.${audience}`)}
          </button>
        ))}
      </div>
    </div>
  )
}
