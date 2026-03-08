import { useState, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle } from 'lucide-react'
import { CategoryChips } from '@/features/unsplash-topic-browser/components/CategoryChips'
import { SearchBar } from '@/features/unsplash-topic-browser/components/SearchBar'
import { PhotoGrid } from '@/features/unsplash-topic-browser/components/PhotoGrid'
import { PhotoDetailModal } from '@/features/unsplash-topic-browser/components/PhotoDetailModal'
import { useUnsplashTopics } from '@/features/unsplash-topic-browser/hooks/useUnsplashTopics'
import { usePhotosByTopic } from '@/features/unsplash-topic-browser/hooks/usePhotosByTopic'
import { useUnsplashSearch } from '@/features/unsplash-topic-browser/hooks/useUnsplashSearch'
import type { UnsplashPhoto } from '@/features/unsplash-topic-browser/api/unsplashTopicApi'

type PageMode = 'topic' | 'search'

export default function UnsplashTopicBrowserPage() {
  const { t } = useTranslation()
  const [mode, setMode] = useState<PageMode>('topic')
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null)
  const [isRateLimited, setIsRateLimited] = useState(false)

  const { data: topics = [], isLoading: topicsLoading, error: topicsError } = useUnsplashTopics()

  // Auto-select first topic on load
  useEffect(() => {
    if (topics.length > 0 && !selectedTopicId) {
      setSelectedTopicId(topics[0]?.id ?? null)
    }
  }, [topics, selectedTopicId])

  // Check for rate limit errors
  useEffect(() => {
    if (topicsError) {
      const err = topicsError as { response?: { status?: number } }
      setIsRateLimited(err?.response?.status === 429)
    }
  }, [topicsError])

  const topicPhotos = usePhotosByTopic(mode === 'topic' ? selectedTopicId : null)
  const searchResults = useUnsplashSearch(mode === 'search' ? searchQuery : '')

  const handleTopicSelect = useCallback(
    (topicId: string) => {
      setSelectedTopicId(topicId)
      setMode('topic')
      setSearchQuery('')
      topicPhotos.reset()
    },
    [topicPhotos],
  )

  const handleSearch = useCallback(
    (query: string) => {
      setSearchQuery(query)
      setMode('search')
      searchResults.reset()
    },
    [searchResults],
  )

  const handleSearchClear = useCallback(() => {
    setSearchQuery('')
    setMode('topic')
    searchResults.reset()
  }, [searchResults])

  const handlePhotoClick = useCallback((photo: UnsplashPhoto) => {
    setSelectedPhotoId(photo.id)
  }, [])

  const activeData = mode === 'search' ? searchResults : topicPhotos

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-white">{t('unsplash.pageTitle')}</h1>
        <p className="text-brand-muted text-sm mt-1">{t('unsplash.pageSubtitle')}</p>
      </div>

      {/* Rate limit banner */}
      {isRateLimited && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{t('unsplash.rateLimited')}</p>
        </div>
      )}

      {/* Controls row */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <SearchBar onSearch={handleSearch} onClear={handleSearchClear} />
      </div>

      {/* Category chips */}
      {mode === 'topic' && (
        <CategoryChips
          topics={topics}
          selectedTopicId={selectedTopicId}
          onSelect={handleTopicSelect}
          isLoading={topicsLoading}
        />
      )}

      {/* Photo grid */}
      <PhotoGrid
        photos={activeData.photos}
        isLoading={activeData.isLoading}
        isFetchingMore={activeData.isFetchingMore}
        hasMore={activeData.hasMore}
        isError={activeData.isError}
        onLoadMore={activeData.loadMore}
        onPhotoClick={handlePhotoClick}
        emptyMessage={
          mode === 'search' ? t('unsplash.searchEmpty') : t('unsplash.noResults')
        }
      />

      {/* Detail modal */}
      {selectedPhotoId && (
        <PhotoDetailModal
          photoId={selectedPhotoId}
          onClose={() => setSelectedPhotoId(null)}
          onAssignSuccess={() => setSelectedPhotoId(null)}
        />
      )}
    </div>
  )
}
