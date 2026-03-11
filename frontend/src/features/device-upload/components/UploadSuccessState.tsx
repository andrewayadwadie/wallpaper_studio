import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { CheckCircle2 } from 'lucide-react'
import type { UploadResult } from '../api/uploadApi'

interface UploadSuccessStateProps {
  result: UploadResult
  onUploadAnother: () => void
}

export function UploadSuccessState({ result, onUploadAnother }: UploadSuccessStateProps) {
  const { t } = useTranslation()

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
