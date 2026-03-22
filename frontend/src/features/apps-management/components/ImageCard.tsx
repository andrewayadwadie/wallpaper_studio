import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pencil, Trash2, Star, Film } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Badge } from '@/shared/components/ui/badge'
import type { ImageSummary } from '../api/appsManagementApi'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import { useDeleteImage } from '../hooks/useDeleteImage'

interface ImageCardProps {
  image: ImageSummary
  appId: string
  categoryId: string
  onEdit: () => void
}

export function ImageCard({ image, appId, categoryId, onEdit }: ImageCardProps) {
  const { t } = useTranslation()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const deleteImage = useDeleteImage(appId, categoryId)

  return (
    <>
      <div className="relative group rounded-md overflow-hidden bg-brand-sidebar border border-white/10">
        {image.mediaType === 'VIDEO' ? (
          <div className="relative w-full h-28">
            <video
              src={image.imageUrl}
              className="w-full h-full object-cover"
              preload="metadata"
              muted
              playsInline
            />
            <div className="absolute bottom-1 left-1 bg-black/60 rounded p-0.5">
              <Film className="w-3 h-3 text-white" />
            </div>
          </div>
        ) : (
          <img
            src={image.thumbUrl}
            alt={image.photographerName}
            className="w-full h-28 object-cover"
            loading="lazy"
          />
        )}

        {image.isTopRated && (
          <div className="absolute top-1 start-1">
            <Badge className="bg-brand-cyan text-brand-bg text-[10px] px-1.5 py-0.5 gap-0.5">
              <Star className="h-2.5 w-2.5" />
              {t('manage.image.topRated')}
            </Badge>
          </div>
        )}

        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 bg-white/10 hover:bg-white/20 text-white"
            onClick={onEdit}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 bg-white/10 hover:bg-red-600/60 text-white"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="absolute bottom-0 start-0 end-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1.5">
          <p className="text-[10px] text-white/70 truncate">
            {t('manage.image.photographer', { name: image.photographerName })}
          </p>
        </div>
      </div>

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('manage.image.delete')}
        description={t('manage.image.deleteConfirm')}
        onConfirm={() => deleteImage.mutate(image.id, { onSuccess: () => setDeleteOpen(false) })}
        isLoading={deleteImage.isPending}
      />
    </>
  )
}
