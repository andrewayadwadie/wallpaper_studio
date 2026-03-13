import { useQuery } from '@tanstack/react-query'
import { getCategoryImages } from '../api/appsManagementApi'

export function useCategoryImages(appId: string, categoryId: string, page: number, isExpanded: boolean) {
  return useQuery({
    queryKey: ['images', categoryId, page],
    queryFn: () => getCategoryImages(appId, categoryId, page, 20),
    enabled: !!categoryId && isExpanded,
    staleTime: 60_000,
  })
}
