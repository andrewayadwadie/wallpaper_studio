import { useQuery } from '@tanstack/react-query'
import { getApp } from '../api/appsManagementApi'

export function useApp(id: string | null) {
  return useQuery({
    queryKey: ['apps', id],
    queryFn: () => getApp(id!),
    enabled: !!id,
    staleTime: 30_000,
  })
}
