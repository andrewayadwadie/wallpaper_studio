import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateAppUser, type UpdateAppUserInput } from '../api/appUsersApi'

export function useUpdateAppUser(appId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, data }: { userId: string; data: UpdateAppUserInput }) =>
      updateAppUser(appId, userId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app-users', appId] })
    },
  })
}
