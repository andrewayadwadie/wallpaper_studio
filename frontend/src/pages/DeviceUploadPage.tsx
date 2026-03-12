import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import { DropZone } from '@/features/device-upload/components/DropZone'
import { FilePreview } from '@/features/device-upload/components/FilePreview'
import { UploadForm } from '@/features/device-upload/components/UploadForm'
import { UploadProgressBar } from '@/features/device-upload/components/UploadProgressBar'
import { UploadSuccessState } from '@/features/device-upload/components/UploadSuccessState'
import { useUploadImage } from '@/features/device-upload/hooks/useUploadImage'
import type { UploadResult } from '@/features/device-upload/api/uploadApi'

type PageState = 'idle' | 'file-selected' | 'uploading' | 'success' | 'error'

export default function DeviceUploadPage() {
  const { t } = useTranslation()

  const [pageState, setPageState] = useState<PageState>('idle')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [isTopRated, setIsTopRatedState] = useState(false)
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const { mutate, isPending, progress, reset: resetMutation } = useUploadImage()

  function handleFileValid(file: File) {
    setSelectedFile(file)
    setPageState('file-selected')
    setServerError(null)
  }

  function handleFormSubmit(categoryId: string, topRated: boolean) {
    if (!selectedFile) return
    setSelectedCategoryId(categoryId)
    setIsTopRatedState(topRated)
    setPageState('uploading')
    setServerError(null)

    mutate(
      { file: selectedFile, categoryId, isTopRated: topRated },
      {
        onSuccess: (result) => {
          setUploadResult(result)
          setPageState('success')
        },
        onError: (err) => {
          let message = t('upload.error.uploadFailed')
          if (axios.isAxiosError(err)) {
            const code = err.response?.data?.code as string | undefined
            if (code === 'CATEGORY_NOT_FOUND') {
              message = t('upload.error.categoryNotFound')
            } else if (code === 'STORAGE_UNAVAILABLE') {
              message = t('upload.error.storageUnavailable')
            }
          }
          setServerError(message)
          setPageState('error')
        },
      },
    )
  }

  function handleRetry() {
    if (!selectedFile || !selectedCategoryId) return
    setPageState('uploading')
    setServerError(null)

    mutate(
      { file: selectedFile, categoryId: selectedCategoryId, isTopRated },
      {
        onSuccess: (result) => {
          setUploadResult(result)
          setPageState('success')
        },
        onError: (err) => {
          let message = t('upload.error.uploadFailed')
          if (axios.isAxiosError(err)) {
            const code = err.response?.data?.code as string | undefined
            if (code === 'CATEGORY_NOT_FOUND') {
              message = t('upload.error.categoryNotFound')
            } else if (code === 'STORAGE_UNAVAILABLE') {
              message = t('upload.error.storageUnavailable')
            }
          }
          setServerError(message)
          setPageState('error')
        },
      },
    )
  }

  function handleUploadAnother() {
    setPageState('idle')
    setSelectedFile(null)
    setSelectedCategoryId('')
    setIsTopRatedState(false)
    setUploadResult(null)
    setServerError(null)
    resetMutation()
  }

  if (pageState === 'success' && uploadResult) {
    return (
      <div className="max-w-xl mx-auto">
        <UploadSuccessState result={uploadResult} onUploadAnother={handleUploadAnother} />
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

      {pageState === 'idle' && (
        <DropZone onFileValid={handleFileValid} />
      )}

      {(pageState === 'file-selected' || pageState === 'uploading' || pageState === 'error') && selectedFile && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-4">
            <FilePreview file={selectedFile} />
            <button
              onClick={() => {
                setPageState('idle')
                setSelectedFile(null)
                setServerError(null)
                resetMutation()
              }}
              className="text-brand-muted text-sm hover:text-white transition-colors text-center"
            >
              ← Choose a different file
            </button>
          </div>

          <div className="flex flex-col gap-4">
            {pageState === 'error' && serverError && (
              <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
                <p className="text-red-400 text-sm">{serverError}</p>
                <button
                  onClick={handleRetry}
                  className="mt-3 w-full py-2 rounded-lg border border-red-400/50 text-red-400 text-sm hover:bg-red-400/10 transition-colors"
                >
                  Retry
                </button>
              </div>
            )}

            {pageState === 'uploading' && (
              <UploadProgressBar percent={progress} />
            )}

            <UploadForm
              onSubmit={handleFormSubmit}
              isUploading={isPending || pageState === 'uploading'}
            />
          </div>
        </div>
      )}
    </div>
  )
}
