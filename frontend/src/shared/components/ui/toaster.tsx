import { useTranslation } from 'react-i18next'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useToastStore, type ToastVariant } from '@/shared/store/useToastStore'

const variantStyles: Record<ToastVariant, string> = {
  success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
  error: 'border-red-500/40 bg-red-500/10 text-red-200',
  info: 'border-white/15 bg-brand-card text-white',
}

function VariantIcon({ variant }: { variant: ToastVariant }) {
  const className = 'h-4 w-4 shrink-0'
  if (variant === 'success') return <CheckCircle2 className={className} />
  if (variant === 'error') return <XCircle className={className} />
  return <Info className={className} />
}

/**
 * Mounted once at the app root. Uses logical inset properties so it sits in the
 * trailing corner in both LTR and RTL.
 */
export function Toaster() {
  const { t } = useTranslation()
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)

  if (toasts.length === 0) return null

  return (
    <div
      className="fixed bottom-4 end-4 z-[100] flex w-full max-w-sm flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      {toasts.map((entry) => (
        <div
          key={entry.id}
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm shadow-lg backdrop-blur ${variantStyles[entry.variant]}`}
        >
          <VariantIcon variant={entry.variant} />
          <span className="flex-1 break-words text-start">{entry.message}</span>
          <button
            type="button"
            onClick={() => dismiss(entry.id)}
            className="shrink-0 opacity-60 transition-opacity hover:opacity-100"
            aria-label={t('common.dismiss', { defaultValue: 'Dismiss' })}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
