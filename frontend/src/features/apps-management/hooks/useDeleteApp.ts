import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteApp, type AppSummary } from '../api/appsManagementApi'

export function useDeleteApp() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteApp(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['apps'] })
      const previous = queryClient.getQueryData<AppSummary[]>(['apps'])
      queryClient.setQueryData<AppSummary[]>(['apps'], (old = []) => old.filter((app) => app.id !== id))
      return { previous }
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(['apps'], context?.previous)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['apps'] })
    },
  })
}
