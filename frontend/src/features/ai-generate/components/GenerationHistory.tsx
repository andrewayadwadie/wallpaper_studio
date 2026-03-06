import { useTranslation } from 'react-i18next'
import { Download, PlusSquare } from 'lucide-react'
import { Skeleton } from '@/shared/components/Skeleton'
import { useGenerationHistory } from '../hooks/useGenerationHistory'
import type { HistoryItem } from '../api/aiApi'

interface GenerationHistoryProps {
  onAddToApp: (item: HistoryItem) => void
  onDownload: (item: HistoryItem) => void
}

export function GenerationHistory({ onAddToApp, onDownload }: GenerationHistoryProps) {
  const { t } = useTranslation()
  const { data, isLoading, page, setPage } = useGenerationHistory()

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[9/16] rounded-xl" />
        ))}
      </div>
    )
  }

  if (!data || data.items.length === 0) {
    return (
      <div className="flex items-center justify-center py-16 rounded-xl border border-dashed border-brand-border">
        <p className="text-brand-muted text-sm">{t('aiGenerate.history.empty')}</p>
      </div>
    )
  }

  const totalPages = Math.ceil(data.total / data.limit)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {data.items.map((item) => (
          <div
            key={item.id}
            className="group relative rounded-xl overflow-hidden border border-brand-border bg-brand-card"
          >
            <img
              src={item.cloudinaryUrl}
              alt={item.prompt}
              className="w-full aspect-[9/16] object-cover"
            />
            {/* Overlay on hover */}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3 gap-2">
              <p className="text-white text-xs line-clamp-2">{item.prompt}</p>
              <div className="flex gap-1.5">
                <button
                  onClick={() => onAddToApp(item)}
                  className="flex-1 py-1.5 rounded-md bg-brand-cyan/20 text-brand-cyan text-xs flex items-center justify-center gap-1 hover:bg-brand-cyan/30 transition-colors"
                >
                  <PlusSquare className="w-3 h-3" />
                  Add
                </button>
                <button
                  onClick={() => onDownload(item)}
                  className="flex-1 py-1.5 rounded-md bg-white/10 text-white text-xs flex items-center justify-center gap-1 hover:bg-white/20 transition-colors"
                >
                  <Download className="w-3 h-3" />
                  Save
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
            className="px-4 py-1.5 rounded-lg border border-brand-border text-brand-muted text-sm disabled:opacity-40 hover:text-white hover:border-white/20 transition-colors"
          >
            ←
          </button>
          <span className="px-3 py-1.5 text-sm text-brand-muted">
            {page} / {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
            className="px-4 py-1.5 rounded-lg border border-brand-border text-brand-muted text-sm disabled:opacity-40 hover:text-white hover:border-white/20 transition-colors"
          >
            →
          </button>
        </div>
      )}
    </div>
  )
}
