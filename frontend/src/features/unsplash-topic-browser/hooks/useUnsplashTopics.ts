import { useQuery } from '@tanstack/react-query'
import { fetchTopics } from '../api/unsplashTopicApi'

export function useUnsplashTopics() {
  return useQuery({
    queryKey: ['unsplash-topics'],
    queryFn: fetchTopics,
    staleTime: 60 * 60 * 1000, // 1 hour — mirrors server cache
  })
}
