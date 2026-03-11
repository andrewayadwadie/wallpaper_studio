import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteImage, type ImageSummary } from '../api/appsManagementApi'

export function useDeleteImage(appId: string, categoryId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (imageId: string) => deleteImage(imageId),
    onMutate: async (imageId) => {
      await queryClient.cancelQueries({ queryKey: ['images', categoryId] })
      const previousPages = queryClient.getQueriesData<{ images: ImageSummary[] }>({ queryKey: ['images', categoryId] })

      queryClient.setQueriesData<{ images: ImageSummary[]; pagination: unknown }>(
        { queryKey: ['images', categoryId] },
        (old) => old ? { ...old, images: old.images.filter((img) => img.id !== imageId) } : old,
      )
      return { previousPages }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousPages) {
        for (const [queryKey, data] of context.previousPages) {
          queryClient.setQueryData(queryKey, data)
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['images', categoryId] })
      queryClient.invalidateQueries({ queryKey: ['categories', appId] })
    },
  })
}
