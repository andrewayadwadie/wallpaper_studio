import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteAppUser } from '../api/appUsersApi'

export function useDeleteAppUser(appId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: string) => deleteAppUser(appId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app-users', appId] })
    },
  })
}
