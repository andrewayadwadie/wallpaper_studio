import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, Settings2 } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

interface AdvancedOptionsProps {
  children: ReactNode
}

export function AdvancedOptions({ children }: AdvancedOptionsProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="border border-brand-border rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-brand-muted hover:text-white transition-colors"
      >
        <span className="flex items-center gap-2">
          <Settings2 className="w-4 h-4" />
          {t('aiGenerate.advanced.title')}
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 transition-transform',
            isOpen && 'rotate-180',
          )}
        />
      </button>

      {isOpen && (
        <div className="px-4 pb-4 space-y-4 border-t border-brand-border pt-4">
          {children}
        </div>
      )}
    </div>
  )
}
