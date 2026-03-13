import { useQuery } from '@tanstack/react-query'
import { listApps } from '../api/appsManagementApi'

export function useApps() {
  return useQuery({
    queryKey: ['apps'],
    queryFn: listApps,
    staleTime: 30_000,
  })
}
