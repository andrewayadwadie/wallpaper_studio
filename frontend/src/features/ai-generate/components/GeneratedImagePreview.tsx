import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ZoomIn, X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { GeneratedImageData } from '../api/aiApi'

interface GeneratedImagePreviewProps {
  image: GeneratedImageData | null
  onDownload: () => void
}

export function GeneratedImagePreview({ image, onDownload: _onDownload }: GeneratedImagePreviewProps) {
  const { t } = useTranslation()
  const [isFullscreen, setIsFullscreen] = useState(false)

  if (!image) {
    return (
      <div className="flex items-center justify-center h-64 rounded-xl border border-dashed border-brand-border bg-brand-card">
        <p className="text-brand-muted text-sm">{t('aiGenerate.preview.empty')}</p>
      </div>
    )
  }

  return (
    <>
      <div className="relative rounded-xl overflow-hidden bg-brand-card border border-brand-border group">
        <img
          src={image.cloudinaryUrl}
          alt={image.prompt}
          className="w-full object-cover max-h-[500px]"
        />
        {/* Zoom button */}
        <button
          onClick={() => setIsFullscreen(true)}
          className="absolute top-3 end-3 p-2 rounded-lg bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
          title={t('aiGenerate.preview.zoom')}
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        {/* Cached badge */}
        {image.cached && (
          <div className="absolute top-3 start-3 px-2 py-1 rounded-md bg-brand-purple/80 text-white text-xs">
            {t('aiGenerate.cached')}
          </div>
        )}
      </div>

      {/* Metadata */}
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-brand-muted">
        <div>
          <span className="block text-white/50">Style</span>
          <span className="capitalize">{image.style}</span>
        </div>
        <div>
          <span className="block text-white/50">Size</span>
          <span>{image.size}</span>
        </div>
        <div>
          <span className="block text-white/50">Provider</span>
          <span className="capitalize">{image.provider}</span>
        </div>
      </div>

      {/* Fullscreen dialog */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setIsFullscreen(false)}
        >
          <button
            className="absolute top-4 end-4 p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
            onClick={() => setIsFullscreen(false)}
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={image.cloudinaryUrl}
            alt={image.prompt}
            className={cn('max-w-full max-h-full object-contain rounded-lg')}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  )
}
