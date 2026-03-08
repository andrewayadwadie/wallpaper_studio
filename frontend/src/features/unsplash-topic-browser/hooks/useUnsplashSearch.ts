import { useState, useCallback, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { searchPhotos, type UnsplashPhoto } from '../api/unsplashTopicApi'

export function useUnsplashSearch(query: string) {
  const [page, setPage] = useState(1)
  const [accumulatedPhotos, setAccumulatedPhotos] = useState<UnsplashPhoto[]>([])
  const [totalPages, setTotalPages] = useState(0)

  const { data, isFetching, isError, error } = useQuery({
    queryKey: ['unsplash-search', query, page],
    queryFn: async () => {
      if (!query.trim()) {
        return { photos: [] as UnsplashPhoto[], total: 0, totalPages: 0, page: 1, perPage: 20 }
      }
      return searchPhotos(query, page)
    },
    enabled: !!query.trim(),
    staleTime: 3 * 60 * 1000,
  })

  // TanStack Query v5: onSuccess removed — accumulate results via useEffect
  useEffect(() => {
    if (!data) return
    if (page === 1) {
      setAccumulatedPhotos(data.photos)
    } else {
      setAccumulatedPhotos((prev) => [...prev, ...data.photos])
    }
    setTotalPages(data.totalPages)
  }, [data, page])

  const hasMore = page < totalPages

  const loadMore = useCallback(() => {
    if (!isFetching && hasMore) {
      setPage((p) => p + 1)
    }
  }, [isFetching, hasMore])

  const reset = useCallback(() => {
    setPage(1)
    setAccumulatedPhotos([])
    setTotalPages(0)
  }, [])

  return {
    photos: accumulatedPhotos,
    total: data?.total ?? 0,
    isLoading: isFetching && page === 1 && accumulatedPhotos.length === 0,
    isFetchingMore: isFetching && page > 1,
    hasMore,
    loadMore,
    reset,
    isError,
    error,
  }
}
