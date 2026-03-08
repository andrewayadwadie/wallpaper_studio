import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { Skeleton } from '@/shared/components/Skeleton'
import type { StyleItem } from '../api/aiApi'

const CATEGORY_ORDER = [
  { key: 'original', i18nKey: 'categoryOriginal' },
  { key: 'cultural', i18nKey: 'categoryCultural' },
  { key: 'artistic', i18nKey: 'categoryArtistic' },
  { key: 'scientific', i18nKey: 'categoryScientific' },
  { key: 'nature-specialized', i18nKey: 'categoryNature' },
  { key: 'modern', i18nKey: 'categoryModern' },
]

interface StyleSelectorProps {
  value: string
  onChange: (value: string) => void
  styles: StyleItem[]
  isLoading?: boolean
}

export function StyleSelector({ value, onChange, styles, isLoading }: StyleSelectorProps) {
  const { t } = useTranslation()
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set())

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="h-6 w-32 rounded mb-2" />
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 3 }).map((_, j) => (
                <Skeleton key={j} className="h-10 rounded-lg" />
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Group styles by category
  const grouped = CATEGORY_ORDER.map((cat) => ({
    ...cat,
    styles: styles.filter((s) => s.category === cat.key),
  })).filter((g) => g.styles.length > 0)

  function toggleCategory(key: string) {
    setCollapsedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="space-y-3">
      {grouped.map((group) => {
        const isCollapsed = collapsedCategories.has(group.key)
        const hasSelected = group.styles.some((s) => s.id === value)

        return (
          <div key={group.key}>
            {/* Category header */}
            <button
              type="button"
              onClick={() => toggleCategory(group.key)}
              className="flex items-center gap-2 w-full text-left mb-2 group"
            >
              <ChevronDown
                className={cn(
                  'w-4 h-4 text-brand-muted transition-transform',
                  isCollapsed && '-rotate-90',
                )}
              />
              <span
                className={cn(
                  'text-xs font-semibold uppercase tracking-wider',
                  hasSelected ? 'text-brand-cyan' : 'text-brand-muted group-hover:text-white',
                )}
              >
                {t(`aiGenerate.styles.${group.i18nKey}`)}
              </span>
              <span className="text-xs text-brand-muted/50">({group.styles.length})</span>
            </button>

            {/* Style chips */}
            {!isCollapsed && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {group.styles.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => onChange(style.id)}
                    className={cn(
                      'py-2 px-3 rounded-lg text-sm font-medium border transition-colors text-left flex items-center gap-1.5',
                      value === style.id
                        ? 'bg-brand-cyan/10 border-brand-cyan text-brand-cyan'
                        : 'border-brand-border text-brand-muted hover:text-white hover:border-white/20',
                    )}
                  >
                    <span>{style.emoji}</span>
                    <span className="truncate">{t(`aiGenerate.styles.${style.id}`)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
