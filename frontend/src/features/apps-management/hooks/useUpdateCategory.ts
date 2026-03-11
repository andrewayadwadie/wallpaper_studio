import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateCategory, type CategorySummary } from '../api/appsManagementApi'

export function useUpdateCategory(appId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ categoryId, body }: { categoryId: string; body: { name?: string; displayOrder?: number } }) =>
      updateCategory(appId, categoryId, body),
    onMutate: async ({ categoryId, body }) => {
      await queryClient.cancelQueries({ queryKey: ['categories', appId] })
      const previous = queryClient.getQueryData<CategorySummary[]>(['categories', appId])

      queryClient.setQueryData<CategorySummary[]>(['categories', appId], (old = []) =>
        old.map((cat) => (cat.id === categoryId ? { ...cat, ...body } : cat)),
      )
      return { previous }
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(['categories', appId], context?.previous)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['categories', appId] })
    },
  })
}
