import { useTranslation } from 'react-i18next'
import { RefreshCw } from 'lucide-react'
import type { UnsplashPhoto } from '../api/unsplashTopicApi'
import { PhotoCard } from './PhotoCard'
import { SkeletonCard } from './SkeletonCard'

interface PhotoGridProps {
  photos: UnsplashPhoto[]
  isLoading: boolean
  isFetchingMore: boolean
  hasMore: boolean
  isError: boolean
  onLoadMore: () => void
  onPhotoClick: (photo: UnsplashPhoto) => void
  emptyMessage?: string
}

const SKELETON_COUNT = 12

export function PhotoGrid({
  photos,
  isLoading,
  isFetchingMore,
  hasMore,
  isError,
  onLoadMore,
  onPhotoClick,
  emptyMessage,
}: PhotoGridProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  if (!isLoading && photos.length === 0 && !isError) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-brand-muted text-lg">{emptyMessage ?? t('unsplash.noResults')}</p>
        <p className="text-brand-muted/60 text-sm mt-2">{t('unsplash.noResultsHint')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {photos.map((photo) => (
          <PhotoCard key={photo.id} photo={photo} onClick={onPhotoClick} />
        ))}
        {isFetchingMore &&
          Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={`more-${i}`} />)}
      </div>

      {isError && (
        <div className="flex flex-col items-center gap-3 py-6">
          <p className="text-red-400 text-sm">{t('unsplash.loadMoreError')}</p>
          <button
            type="button"
            onClick={onLoadMore}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 text-white text-sm hover:bg-white/20 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            {t('unsplash.retry')}
          </button>
        </div>
      )}

      {!isError && hasMore && !isFetchingMore && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onLoadMore}
            className="px-6 py-2.5 rounded-lg bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors"
          >
            {t('unsplash.loadMore')}
          </button>
        </div>
      )}
    </div>
  )
}
