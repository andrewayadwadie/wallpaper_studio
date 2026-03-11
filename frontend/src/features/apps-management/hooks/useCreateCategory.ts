import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createCategory, type CategorySummary } from '../api/appsManagementApi'

export function useCreateCategory(appId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: { name: string; displayOrder: number }) => createCategory(appId, body),
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: ['categories', appId] })
      const previous = queryClient.getQueryData<CategorySummary[]>(['categories', appId])

      const temp: CategorySummary = {
        id: `temp-${Date.now()}`,
        name: body.name,
        displayOrder: body.displayOrder,
        appId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        _count: { imageAssignments: 0 },
      }

      queryClient.setQueryData<CategorySummary[]>(['categories', appId], (old = []) => [...old, temp])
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
