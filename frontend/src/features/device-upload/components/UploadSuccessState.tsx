import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { CheckCircle2 } from 'lucide-react'
import type { UploadResult } from '../api/uploadApi'

interface UploadSuccessStateSingleProps {
  mode?: 'single'
  result: UploadResult
  onUploadAnother: () => void
  successCount?: never
  totalCount?: never
  onGoToManage?: never
}

interface UploadSuccessStateBatchProps {
  mode: 'batch'
  result?: never
  onUploadAnother: () => void
  successCount: number
  totalCount: number
  onGoToManage?: () => void
}

type UploadSuccessStateProps = UploadSuccessStateSingleProps | UploadSuccessStateBatchProps

export function UploadSuccessState(props: UploadSuccessStateProps) {
  const { t } = useTranslation()
  const { mode = 'single', onUploadAnother } = props

  if (mode === 'batch') {
    const { successCount, totalCount, onGoToManage } = props as UploadSuccessStateBatchProps
    return (
      <div className="flex flex-col items-center gap-6 py-12 text-center">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-green-500/20">
          <CheckCircle2 className="w-8 h-8 text-green-400" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-white">{t('upload.success.title')}</h2>
          <p className="text-brand-muted mt-2">
            {t('upload.batch.summary', { success: successCount, total: totalCount })}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
          {onGoToManage && (
            <button
              onClick={onGoToManage}
              className="flex-1 py-3 rounded-lg border border-brand-cyan text-brand-cyan font-semibold text-sm text-center transition-colors hover:bg-brand-cyan/10"
            >
              {t('upload.batch.goToManage')}
            </button>
          )}
          <button
            onClick={onUploadAnother}
            className="flex-1 py-3 rounded-lg bg-brand-cyan text-brand-bg font-semibold text-sm transition-opacity hover:opacity-90"
          >
            {t('upload.batch.uploadAnother')}
          </button>
        </div>
      </div>
    )
  }

  // Single mode
  const { result } = props as UploadSuccessStateSingleProps
  return (
    <div className="flex flex-col items-center gap-6 py-12 text-center">
      <div className="flex items-center justify-center w-16 h-16 rounded-full bg-green-500/20">
        <CheckCircle2 className="w-8 h-8 text-green-400" />
      </div>

      <div>
        <h2 className="text-2xl font-bold text-white">{t('upload.success.title')}</h2>
      </div>

      {result.thumbUrl && (
        <div className="w-48 h-48 rounded-xl overflow-hidden border border-white/10">
          <img
            src={result.thumbUrl}
            alt="Uploaded"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
        <Link
          to="/dashboard/manage"
          className="flex-1 py-3 rounded-lg border border-brand-cyan text-brand-cyan font-semibold text-sm text-center transition-colors hover:bg-brand-cyan/10"
        >
          {t('upload.success.viewInApp')}
        </Link>
        <button
          onClick={onUploadAnother}
          className="flex-1 py-3 rounded-lg bg-brand-cyan text-brand-bg font-semibold text-sm transition-opacity hover:opacity-90"
        >
          {t('upload.success.uploadAnother')}
        </button>
      </div>
    </div>
  )
}
