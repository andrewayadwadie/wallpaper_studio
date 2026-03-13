import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle, FileImage, X, RefreshCw } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { FileEntry } from '../types/batch'
import { UploadProgressBar } from './UploadProgressBar'

interface FileCardProps {
  entry: FileEntry
  onRemove: (id: string) => void
  onRetry?: (id: string) => void
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function FileCard({ entry, onRemove, onRetry }: FileCardProps) {
  const { t } = useTranslation()
  const objectUrlRef = useRef<string | null>(null)
  const [thumbUrl, setThumbUrl] = useState<string | null>(null)

  const isHeic = entry.file.type === 'image/heic'

  useEffect(() => {
    if (!isHeic) {
      const url = URL.createObjectURL(entry.file)
      objectUrlRef.current = url
      setThumbUrl(url)
      return () => {
        URL.revokeObjectURL(url)
        objectUrlRef.current = null
      }
    }
    return undefined
  }, [entry.file, isHeic])

  const isInvalid = entry.status === 'invalid'
  const isUploading = entry.status === 'uploading'
  const isSuccess = entry.status === 'success'
  const isError = entry.status === 'error'

  return (
    <div
      role="listitem"
      className={cn(
        'relative flex flex-col rounded-xl overflow-hidden border bg-brand-card',
        isInvalid ? 'border-red-500/50 opacity-75' : 'border-white/10',
      )}
    >
      {/* Thumbnail area */}
      <div className="relative aspect-square w-full overflow-hidden bg-brand-sidebar">
        {isHeic || !thumbUrl ? (
          <div className="flex items-center justify-center w-full h-full">
            <FileImage className="w-10 h-10 text-brand-muted" />
          </div>
        ) : (
          <img
            src={thumbUrl}
            alt={entry.file.name}
            className="w-full h-full object-cover"
          />
        )}

        {/* Invalid overlay */}
        {isInvalid && (
          <div className="absolute inset-0 bg-red-900/60 rounded-none flex items-center justify-center p-2">
            <p className="text-red-200 text-xs text-center leading-tight">
              {t(entry.validationError ?? 'upload.error.uploadFailed')}
            </p>
          </div>
        )}

        {/* Success overlay */}
        {isSuccess && (
          <div className="absolute inset-0 bg-green-900/60 flex flex-col items-center justify-center gap-1">
            <CheckCircle className="w-8 h-8 text-green-400" />
            <span className="text-green-300 text-xs font-medium">{t('upload.success.title')}</span>
          </div>
        )}

        {/* Remove button */}
        <button
          type="button"
          onClick={() => onRemove(entry.id)}
          disabled={isUploading}
          aria-label={t('upload.batch.remove')}
          className="absolute top-1 end-1 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center text-white hover:bg-black/80 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Info area */}
      <div className="p-2 flex flex-col gap-1">
        <p className="text-white text-xs font-medium truncate" title={entry.file.name}>
          {entry.file.name}
        </p>
        <p className="text-brand-muted text-xs">{formatBytes(entry.file.size)}</p>
      </div>

      {/* Uploading progress bar */}
      {isUploading && (
        <div className="px-2 pb-2">
          <UploadProgressBar percent={entry.progress} />
        </div>
      )}

      {/* Error state */}
      {isError && (
        <div className="px-2 pb-2 flex flex-col gap-1">
          <p className="text-red-400 text-xs">{t(entry.uploadError ?? 'upload.error.uploadFailed')}</p>
          <button
            type="button"
            onClick={() => onRetry?.(entry.id)}
            aria-label={`${t('unsplash.retry')} ${entry.file.name}`}
            className="flex items-center justify-center gap-1 py-1 rounded-md border border-red-400/50 text-red-400 text-xs hover:bg-red-400/10 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            {t('unsplash.retry')}
          </button>
        </div>
      )}
    </div>
  )
}
