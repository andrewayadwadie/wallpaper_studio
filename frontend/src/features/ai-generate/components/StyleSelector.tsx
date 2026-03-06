import { cn } from '@/shared/lib/utils'
import { Skeleton } from '@/shared/components/Skeleton'
import type { StyleItem } from '../api/aiApi'

interface StyleSelectorProps {
  value: string
  onChange: (value: string) => void
  styles: StyleItem[]
  isLoading?: boolean
}

export function StyleSelector({ value, onChange, styles, isLoading }: StyleSelectorProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 rounded-lg" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {styles.map((style) => (
        <button
          key={style.id}
          type="button"
          onClick={() => onChange(style.id)}
          className={cn(
            'py-2 px-3 rounded-lg text-sm font-medium border transition-colors text-center',
            value === style.id
              ? 'bg-brand-cyan/10 border-brand-cyan text-brand-cyan'
              : 'border-brand-border text-brand-muted hover:text-white hover:border-white/20',
          )}
        >
          {style.label}
        </button>
      ))}
    </div>
  )
}
