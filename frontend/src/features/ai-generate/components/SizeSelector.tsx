import { cn } from '@/shared/lib/utils'
import { Skeleton } from '@/shared/components/Skeleton'
import type { SizeItem } from '../api/aiApi'

interface SizeSelectorProps {
  value: string
  onChange: (value: string) => void
  sizes: SizeItem[]
  isLoading?: boolean
}

export function SizeSelector({ value, onChange, sizes, isLoading }: SizeSelectorProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-14 rounded-lg" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      {sizes.map((size) => (
        <button
          key={size.id}
          type="button"
          onClick={() => onChange(size.id)}
          className={cn(
            'py-3 px-4 rounded-lg border transition-colors text-start',
            value === size.id
              ? 'bg-brand-cyan/10 border-brand-cyan'
              : 'border-brand-border hover:border-white/20',
          )}
        >
          <p
            className={cn(
              'text-sm font-medium',
              value === size.id ? 'text-brand-cyan' : 'text-white',
            )}
          >
            {size.label}
          </p>
          <p className="text-xs text-brand-muted mt-0.5">
            {size.width}×{size.height}
          </p>
        </button>
      ))}
    </div>
  )
}
