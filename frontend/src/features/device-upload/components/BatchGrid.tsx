import { useTranslation } from 'react-i18next'
import type { RefObject } from 'react'
import type { FileEntry } from '../types/batch'
import { FileCard } from './FileCard'

interface BatchGridProps {
  entries: FileEntry[]
  onRemove: (id: string) => void
  onRetry: (id: string) => void
  onClearAll: () => void
  onAddMore: () => void
  onFilesAdded: (files: File[]) => void
  hasUploadsInProgress: boolean
  addMoreInputRef: RefObject<HTMLInputElement>
}

export function BatchGrid({
  entries,
  onRemove,
  onRetry,
  onClearAll,
  onAddMore,
  onFilesAdded,
  hasUploadsInProgress,
  addMoreInputRef,
}: BatchGridProps) {
  const { t } = useTranslation()

  function handleAddMoreInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (files.length > 0) {
      onFilesAdded(files)
    }
    e.target.value = ''
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Action bar */}
      <div className="flex items-center gap-3 rtl:flex-row-reverse">
        <button
          type="button"
          onClick={onClearAll}
          disabled={hasUploadsInProgress}
          className="px-3 py-1.5 rounded-lg border border-white/20 text-brand-muted text-sm hover:text-white hover:border-white/40 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {t('upload.batch.clearAll')}
        </button>
        <button
          type="button"
          onClick={onAddMore}
          disabled={hasUploadsInProgress}
          className="px-3 py-1.5 rounded-lg border border-brand-cyan/40 text-brand-cyan text-sm hover:bg-brand-cyan/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {t('upload.batch.addMore')}
        </button>
      </div>

      {/* Grid */}
      <div
        role="list"
        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3"
      >
        {entries.map((entry) => (
          <FileCard
            key={entry.id}
            entry={entry}
            onRemove={onRemove}
            onRetry={onRetry}
          />
        ))}
      </div>

      {/* Hidden file input for "Add More" */}
      <input
        ref={addMoreInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={handleAddMoreInputChange}
      />
    </div>
  )
}
