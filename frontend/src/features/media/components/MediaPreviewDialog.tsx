import { useTranslation } from 'react-i18next'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import type { MediaItem } from '../api/media.schemas'

interface MediaPreviewDialogProps {
  item: MediaItem | null
  onClose: () => void
}

export function MediaPreviewDialog({ item, onClose }: MediaPreviewDialogProps) {
  const { t } = useTranslation('media')

  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl border-white/10 bg-brand-card">
        <DialogHeader>
          <DialogTitle className="text-start text-sm text-white">
            {item?.title ?? t('preview.title')}
          </DialogTitle>
        </DialogHeader>
        {item && (
          <div className="flex max-h-[70vh] justify-center overflow-hidden rounded-lg bg-black/40">
            <img
              src={item.imageUrl}
              alt={item.title ?? ''}
              className="max-h-[70vh] w-auto object-contain"
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
