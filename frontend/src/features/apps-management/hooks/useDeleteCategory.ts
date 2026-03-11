import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteCategory, type CategorySummary } from '../api/appsManagementApi'

export function useDeleteCategory(appId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (categoryId: string) => deleteCategory(appId, categoryId),
    onMutate: async (categoryId) => {
      await queryClient.cancelQueries({ queryKey: ['categories', appId] })
      const previous = queryClient.getQueryData<CategorySummary[]>(['categories', appId])
      queryClient.setQueryData<CategorySummary[]>(['categories', appId], (old = []) =>
        old.filter((cat) => cat.id !== categoryId),
      )
      return { previous }
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(['categories', appId], context?.previous)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['categories', appId] })
      queryClient.invalidateQueries({ queryKey: ['apps'] })
    },
  })
}
