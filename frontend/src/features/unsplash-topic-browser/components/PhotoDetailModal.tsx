import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { X, Download, Plus, ExternalLink } from 'lucide-react'
import { usePhotoDetail } from '../hooks/usePhotoDetail'
import { triggerDownload } from '../api/unsplashTopicApi'
import { AssignToAppPanel } from './AssignToAppPanel'

interface PhotoDetailModalProps {
  photoId: string | null
  onClose: () => void
  onAssignSuccess?: () => void
}

export function PhotoDetailModal({ photoId, onClose, onAssignSuccess }: PhotoDetailModalProps) {
  const { t } = useTranslation()
  const [showAssignPanel, setShowAssignPanel] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)

  const { data: photo, isLoading } = usePhotoDetail(photoId)

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleDownload = useCallback(async () => {
    if (!photo) return
    setIsDownloading(true)
    try {
      const { downloadUrl } = await triggerDownload(photo.id, photo.downloadLocation)
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = `unsplash-${photo.id}.jpg`
      a.target = '_blank'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } finally {
      setIsDownloading(false)
    }
  }, [photo])

  const handleAssignSuccess = useCallback(() => {
    setShowAssignPanel(false)
    onAssignSuccess?.()
    onClose()
  }, [onAssignSuccess, onClose])

  if (!photoId) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-brand-card rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col lg:flex-row">
        {/* Image side */}
        <div className="relative flex-1 bg-black flex items-center justify-center min-h-64 lg:min-h-0">
          {isLoading && (
            <div className="w-10 h-10 border-2 border-brand-cyan/30 border-t-brand-cyan rounded-full animate-spin" />
          )}
          {photo && (
            <img
              src={photo.urls.regular}
              alt={photo.description ?? `Photo by ${photo.photographer.name}`}
              className="w-full h-full object-contain max-h-[60vh] lg:max-h-[80vh]"
            />
          )}
        </div>

        {/* Info + actions side */}
        <div className="w-full lg:w-80 flex flex-col p-5 border-t lg:border-t-0 lg:border-s border-white/10 overflow-y-auto">
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="self-end text-brand-muted hover:text-white mb-4"
            aria-label={t('unsplash.modal.close')}
          >
            <X className="w-5 h-5" />
          </button>

          {isLoading && (
            <div className="flex flex-col gap-2 animate-pulse">
              <div className="h-4 bg-white/10 rounded w-2/3" />
              <div className="h-3 bg-white/10 rounded w-1/2" />
            </div>
          )}

          {photo && (
            <>
              {/* Photographer credit — required by Unsplash ToS (FR-013) */}
              <div className="mb-4">
                <p className="text-xs text-brand-muted">{t('unsplash.modal.by')}</p>
                <a
                  href={photo.photographer.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-white text-sm font-medium hover:text-brand-cyan transition-colors"
                >
                  {photo.photographer.name}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Download count */}
              <div className="flex items-center gap-1.5 mb-6 text-brand-muted text-xs">
                <Download className="w-3.5 h-3.5" />
                <span>{photo.downloads.toLocaleString()} {t('unsplash.modal.downloadsLabel')}</span>
              </div>

              {/* Actions */}
              {!showAssignPanel ? (
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAssignPanel(true)}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-brand-purple text-white text-sm font-medium hover:bg-brand-purple/80 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    {t('unsplash.modal.addToApp')}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={isDownloading}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-white/10 text-white text-sm font-medium hover:bg-white/20 disabled:opacity-50 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    {isDownloading ? t('unsplash.loading') : t('unsplash.modal.download')}
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-white">{t('unsplash.assign.title')}</h3>
                    <button
                      type="button"
                      onClick={() => setShowAssignPanel(false)}
                      className="text-brand-muted hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <AssignToAppPanel photo={photo} onSuccess={handleAssignSuccess} />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
