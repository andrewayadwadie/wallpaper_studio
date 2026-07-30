import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'

interface BulkDeleteConfirmDialogProps {
  open: boolean
  count: number
  isLoading: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

/** States the exact number of items before anything is removed (spec FR-017). */
export function BulkDeleteConfirmDialog({
  open,
  count,
  isLoading,
  onOpenChange,
  onConfirm,
}: BulkDeleteConfirmDialogProps) {
  const { t } = useTranslation('media')

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="border-white/10 bg-brand-card">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-start text-white">
            {t('bulk.delete.confirmTitle', { count })}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-start text-brand-muted">
            {t('bulk.delete.confirmDescription', { count })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-red-600 text-white hover:bg-red-700"
          >
            {isLoading ? t('common.working') : t('bulk.delete.confirmAction')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
