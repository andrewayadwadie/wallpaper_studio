import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'

export type MediaType = 'image' | 'video'

interface MediaTypeSelectorProps {
  value: MediaType
  onChange: (value: MediaType) => void
}

export function MediaTypeSelector({ value, onChange }: MediaTypeSelectorProps) {
  const { t } = useTranslation()

  return (
    <div className="inline-flex rounded-lg bg-brand-sidebar border border-white/10 p-1">
      <button
        type="button"
        onClick={() => onChange('image')}
        className={cn(
          'px-4 py-2 rounded-md text-sm font-medium transition-colors',
          value === 'image'
            ? 'bg-brand-cyan text-brand-bg'
            : 'text-brand-muted hover:text-white',
        )}
      >
        {t('upload.mediaType.images')}
      </button>
      <button
        type="button"
        onClick={() => onChange('video')}
        className={cn(
          'px-4 py-2 rounded-md text-sm font-medium transition-colors',
          value === 'video'
            ? 'bg-brand-cyan text-brand-bg'
            : 'text-brand-muted hover:text-white',
        )}
      >
        {t('upload.mediaType.videos')}
      </button>
    </div>
  )
}
