import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'
import type { ProviderItem } from '../api/aiApi'

interface ProviderToggleProps {
  value: string
  onChange: (value: string) => void
  providers: ProviderItem[]
}

export function ProviderToggle({ value, onChange, providers }: ProviderToggleProps) {
  const { t } = useTranslation()

  return (
    <div className="flex gap-2">
      {providers.map((provider) => (
        <button
          key={provider.id}
          type="button"
          disabled={!provider.available}
          onClick={() => provider.available && onChange(provider.id)}
          className={cn(
            'flex-1 py-2 px-4 rounded-lg text-sm font-medium border transition-colors',
            value === provider.id && provider.available
              ? 'bg-brand-cyan text-brand-bg border-brand-cyan'
              : 'border-brand-border text-brand-muted hover:text-white hover:border-white/20',
            !provider.available && 'opacity-40 cursor-not-allowed',
          )}
        >
          {provider.label}
          {!provider.available && (
            <span className="ms-1 text-xs">({t('aiGenerate.providers.unavailable')})</span>
          )}
        </button>
      ))}
    </div>
  )
}
