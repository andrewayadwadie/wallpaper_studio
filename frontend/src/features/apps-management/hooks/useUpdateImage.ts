import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateImage, type ImageSummary } from '../api/appsManagementApi'

export function useUpdateImage(categoryId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ imageId, body }: { imageId: string; body: { isTopRated?: boolean; categoryId?: string } }) =>
      updateImage(imageId, body),
    onMutate: async ({ imageId, body }) => {
      await queryClient.cancelQueries({ queryKey: ['images', categoryId] })
      const previousPages = queryClient.getQueriesData<{ images: ImageSummary[] }>({ queryKey: ['images', categoryId] })

      if (body.categoryId && body.categoryId !== categoryId) {
        // Moving to another category — remove from current
        queryClient.setQueriesData<{ images: ImageSummary[]; pagination: unknown }>(
          { queryKey: ['images', categoryId] },
          (old) => old ? { ...old, images: old.images.filter((img) => img.id !== imageId) } : old,
        )
      } else {
        // Patching in place
        queryClient.setQueriesData<{ images: ImageSummary[]; pagination: unknown }>(
          { queryKey: ['images', categoryId] },
          (old) =>
            old
              ? { ...old, images: old.images.map((img) => (img.id === imageId ? { ...img, ...body } : img)) }
              : old,
        )
      }
      return { previousPages }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousPages) {
        for (const [queryKey, data] of context.previousPages) {
          queryClient.setQueryData(queryKey, data)
        }
      }
    },
    onSettled: (_data, _err, vars) => {
      queryClient.invalidateQueries({ queryKey: ['images', categoryId] })
      if (vars.body.categoryId) {
        queryClient.invalidateQueries({ queryKey: ['images', vars.body.categoryId] })
        queryClient.invalidateQueries({ queryKey: ['categories'] })
      }
    },
  })
}
