import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { DropZone } from '@/features/device-upload/components/DropZone'
import { BatchGrid } from '@/features/device-upload/components/BatchGrid'
import { BatchProgressCounter } from '@/features/device-upload/components/BatchProgressCounter'
import { UploadForm } from '@/features/device-upload/components/UploadForm'
import { UploadSuccessState } from '@/features/device-upload/components/UploadSuccessState'
import { useBatchUpload } from '@/features/device-upload/hooks/useBatchUpload'

export default function DeviceUploadPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [notification, setNotification] = useState<string | null>(null)

  const {
    entries,
    dispatch,
    startUpload,
    retryEntry,
    validCount,
    completedCount,
    uploadingCount,
    hasUploadsInProgress,
    allResolved,
    totalCount,
  } = useBatchUpload({
    onNotify: (msgKey) => setNotification(msgKey),
  })

  const addMoreInputRef = useRef<HTMLInputElement>(null)

  // Show notification and auto-clear
  useEffect(() => {
    if (!notification) return
    const timer = setTimeout(() => setNotification(null), 3000)
    return () => clearTimeout(timer)
  }, [notification])

  // Navigation guard — beforeunload
  useEffect(() => {
    if (!hasUploadsInProgress) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [hasUploadsInProgress])

  // In-app navigation guard using TanStack Router useBlocker is not straightforward in v1.
  // The beforeunload handler above covers browser-level navigation.
  // For in-app navigation, we rely on a window.confirm approach when hasUploadsInProgress changes.
  // TODO: Wire TanStack Router useBlocker when available in this project's router version.

  function handleFilesAdded(files: File[]) {
    dispatch({ type: 'ADD_FILES', files })
  }

  function handleFormSubmit(catId: string, topRated: boolean) {
    startUpload(catId, topRated)
  }

  // Summary view when all resolved
  if (allResolved && entries.length > 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <UploadSuccessState
          mode="batch"
          successCount={completedCount}
          totalCount={totalCount}
          onUploadAnother={() => dispatch({ type: 'RESET' })}
          onGoToManage={() => void navigate({ to: '/dashboard/manage' })}
        />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">{t('upload.pageTitle')}</h1>
        <p className="text-brand-muted mt-1">{t('upload.pageSubtitle')}</p>
      </div>

      {/* Notification banner */}
      {notification && (
        <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
          <p className="text-amber-400 text-sm text-center">{t(notification)}</p>
        </div>
      )}

      {/* Drop zone always visible as entry / add-more trigger */}
      <DropZone onFilesAdded={handleFilesAdded} />

      {entries.length > 0 && (
        <div className="mt-6 flex flex-col gap-6">
          <BatchProgressCounter
            uploadingCount={uploadingCount}
            completedCount={completedCount}
            total={totalCount}
          />

          <BatchGrid
            entries={entries}
            onRemove={(id) => dispatch({ type: 'REMOVE_FILE', id })}
            onRetry={retryEntry}
            onClearAll={() => dispatch({ type: 'CLEAR_ALL' })}
            onAddMore={() => addMoreInputRef.current?.click()}
            onFilesAdded={handleFilesAdded}
            hasUploadsInProgress={hasUploadsInProgress}
            addMoreInputRef={addMoreInputRef}
          />

          {/* No valid files message */}
          {validCount === 0 && (
            <p className="text-brand-muted text-sm text-center">{t('upload.batch.noValidFiles')}</p>
          )}

          {validCount > 0 && (
            <UploadForm
              onSubmit={handleFormSubmit}
              isUploading={hasUploadsInProgress}
              submitLabel={
                hasUploadsInProgress
                  ? undefined
                  : t('upload.batch.uploadBatch', { count: validCount })
              }
            />
          )}
        </div>
      )}
    </div>
  )
}
