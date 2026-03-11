import { useState, useEffect, useRef } from 'react'
import { Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface SearchBarProps {
  onSearch: (query: string) => void
  onClear: () => void
}

const DEBOUNCE_MS = 300

export function SearchBar({ onSearch, onClear }: SearchBarProps) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)

    if (value.trim()) {
      timerRef.current = setTimeout(() => {
        onSearch(value.trim())
      }, DEBOUNCE_MS)
    } else {
      onClear()
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [value, onSearch, onClear])

  const handleClear = () => {
    setValue('')
  }

  return (
    <div className="relative flex-1 max-w-md">
      <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t('unsplash.searchPlaceholder')}
        className="w-full bg-brand-sidebar border border-white/10 rounded-lg ps-10 pe-9 py-2 text-sm text-white placeholder-brand-muted focus:outline-none focus:ring-1 focus:ring-brand-cyan"
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute end-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white"
          aria-label="Clear search"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}
