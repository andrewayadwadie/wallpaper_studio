import { useQuery } from '@tanstack/react-query'
import { listCategories } from '../api/appsManagementApi'

export function useCategories(appId: string | null) {
  return useQuery({
    queryKey: ['categories', appId],
    queryFn: () => listCategories(appId!),
    enabled: !!appId,
    staleTime: 30_000,
  })
}
