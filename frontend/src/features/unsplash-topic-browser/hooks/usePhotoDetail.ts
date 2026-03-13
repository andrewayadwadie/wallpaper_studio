import { useQuery } from '@tanstack/react-query'
import { fetchPhoto } from '../api/unsplashTopicApi'

export function usePhotoDetail(photoId: string | null) {
  return useQuery({
    queryKey: ['unsplash-photo', photoId],
    queryFn: () => fetchPhoto(photoId!),
    enabled: !!photoId,
    staleTime: 5 * 60 * 1000,
  })
}
