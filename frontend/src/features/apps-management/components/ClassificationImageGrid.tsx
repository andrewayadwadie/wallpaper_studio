import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageIcon, Layers } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import type { ImageSummary } from '../api/appsManagementApi'
import { useCategoryImages } from '../hooks/useCategoryImages'
import { ImageCard } from './ImageCard'
import { ImageEditModal } from './ImageEditModal'

interface ClassificationImageGridProps {
  appId: string
  categoryId: string
  isExpanded: boolean
}

/**
 * Groups images by classificationName and renders each group
 * with a classification header (thumbnail + name).
 * Falls back to a standard flat grid for images without classificationName.
 */
export function ClassificationImageGrid({ appId, categoryId, isExpanded }: ClassificationImageGridProps) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const [allImages, setAllImages] = useState<ImageSummary[]>([])
  const [editImage, setEditImage] = useState<ImageSummary | null>(null)
  const { data, isLoading } = useCategoryImages(appId, categoryId, page, isExpanded)

  useEffect(() => {
    if (data && page > 1) {
      setAllImages((prev) => {
        const ids = new Set(prev.map((i) => i.id))
        return [...prev, ...data.images.filter((i) => !ids.has(i.id))]
      })
    }
  }, [data, page])

  const displayImages = page === 1 ? (data?.images ?? []) : allImages
  const hasMore = data ? page < data.pagination.totalPages : false

  if (isLoading && page === 1) {
    return (
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-md bg-brand-sidebar" />
        ))}
      </div>
    )
  }

  if (!isLoading && displayImages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-24 text-brand-muted gap-1 pt-3">
        <ImageIcon className="h-6 w-6 opacity-30" />
        <p className="text-xs">{t('manage.image.noImages')}</p>
      </div>
    )
  }

  // Group images by classificationName (if available on the image)
  type ImageWithClassification = ImageSummary & { classificationName?: string; classificationThumbnail?: string }
  const imagesTyped = displayImages as ImageWithClassification[]

  const grouped = new Map<string, ImageWithClassification[]>()
  const ungrouped: ImageWithClassification[] = []

  for (const img of imagesTyped) {
    if (img.classificationName) {
      const key = img.classificationName
      if (!grouped.has(key)) {
        grouped.set(key, [])
      }
      grouped.get(key)!.push(img)
    } else {
      ungrouped.push(img)
    }
  }

  // If no grouping data, fall back to flat grid
  if (grouped.size === 0) {
    return (
      <div className="pt-3">
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {displayImages.map((image) => (
            <ImageCard
              key={image.id}
              image={image}
              appId={appId}
              categoryId={categoryId}
              onEdit={() => setEditImage(image)}
            />
          ))}
        </div>

        {hasMore && (
          <Button
            size="sm"
            variant="ghost"
            className="mt-3 w-full text-brand-muted hover:text-white"
            onClick={() => setPage((p) => p + 1)}
          >
            {t('manage.image.loadMore')}
          </Button>
        )}

        <ImageEditModal
          open={!!editImage}
          onOpenChange={(o) => !o && setEditImage(null)}
          image={editImage}
          appId={appId}
          categoryId={categoryId}
        />
      </div>
    )
  }

  return (
    <div className="pt-3 space-y-4">
      {Array.from(grouped.entries()).map(([clsName, images]) => (
        <div key={clsName}>
          <div className="flex items-center gap-2 mb-2">
            {images[0]?.classificationThumbnail ? (
              <img
                src={images[0].classificationThumbnail}
                alt={clsName}
                className="h-6 w-6 rounded object-cover"
              />
            ) : (
              <Layers className="h-4 w-4 text-brand-muted" />
            )}
            <span className="text-sm font-medium text-white">{clsName}</span>
            <span className="text-xs text-brand-muted">({images.length})</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {images.map((image) => (
              <ImageCard
                key={image.id}
                image={image}
                appId={appId}
                categoryId={categoryId}
                onEdit={() => setEditImage(image)}
              />
            ))}
          </div>
        </div>
      ))}

      {ungrouped.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <ImageIcon className="h-4 w-4 text-brand-muted" />
            <span className="text-sm font-medium text-white">{t('manage.classification.ungrouped')}</span>
            <span className="text-xs text-brand-muted">({ungrouped.length})</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {ungrouped.map((image) => (
              <ImageCard
                key={image.id}
                image={image}
                appId={appId}
                categoryId={categoryId}
                onEdit={() => setEditImage(image)}
              />
            ))}
          </div>
        </div>
      )}

      {hasMore && (
        <Button
          size="sm"
          variant="ghost"
          className="mt-3 w-full text-brand-muted hover:text-white"
          onClick={() => setPage((p) => p + 1)}
        >
          {t('manage.image.loadMore')}
        </Button>
      )}

      <ImageEditModal
        open={!!editImage}
        onOpenChange={(o) => !o && setEditImage(null)}
        image={editImage}
        appId={appId}
        categoryId={categoryId}
      />
    </div>
  )
}
