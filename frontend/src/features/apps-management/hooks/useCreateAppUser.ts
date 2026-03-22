import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createAppUser } from '../api/appUsersApi'

export function useCreateAppUser(appId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Parameters<typeof createAppUser>[1]) => createAppUser(appId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app-users', appId] })
    },
  })
}
