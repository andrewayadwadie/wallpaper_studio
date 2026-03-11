import { useState, useCallback, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchPhotosByTopic, type UnsplashPhoto } from '../api/unsplashTopicApi'

export function usePhotosByTopic(topicId: string | null) {
  const [page, setPage] = useState(1)
  const [accumulatedPhotos, setAccumulatedPhotos] = useState<UnsplashPhoto[]>([])
  const [hasMore, setHasMore] = useState(true)

  const { data, isFetching, isError, error } = useQuery({
    queryKey: ['unsplash-photos-by-topic', topicId, page],
    queryFn: async () => {
      if (!topicId) return { photos: [] as UnsplashPhoto[], page: 1, perPage: 20 }
      return fetchPhotosByTopic(topicId, page)
    },
    enabled: !!topicId,
    staleTime: 5 * 60 * 1000,
  })

  // TanStack Query v5: onSuccess removed — accumulate results via useEffect
  useEffect(() => {
    if (!data) return
    if (page === 1) {
      setAccumulatedPhotos(data.photos)
    } else {
      setAccumulatedPhotos((prev) => [...prev, ...data.photos])
    }
    setHasMore(data.photos.length === data.perPage)
  }, [data, page])

  const loadMore = useCallback(() => {
    if (!isFetching && hasMore) {
      setPage((p) => p + 1)
    }
  }, [isFetching, hasMore])

  const reset = useCallback(() => {
    setPage(1)
    setAccumulatedPhotos([])
    setHasMore(true)
  }, [])

  return {
    photos: accumulatedPhotos,
    isLoading: isFetching && page === 1 && accumulatedPhotos.length === 0,
    isFetchingMore: isFetching && page > 1,
    hasMore,
    loadMore,
    reset,
    isError,
    error,
  }
}
