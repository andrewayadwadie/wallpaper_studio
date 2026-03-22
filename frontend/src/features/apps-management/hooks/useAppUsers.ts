import { useQuery } from '@tanstack/react-query'
import { listAppUsers } from '../api/appUsersApi'

export function useAppUsers(
  appId: string | null,
  params?: { page?: number; search?: string; type?: string },
) {
  return useQuery({
    queryKey: ['app-users', appId, params],
    queryFn: () => listAppUsers(appId!, { page: params?.page, limit: 20, search: params?.search, type: params?.type }),
    enabled: !!appId,
    staleTime: 30_000,
  })
}
