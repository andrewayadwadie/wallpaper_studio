import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  listClassifications,
  createClassification,
  updateClassification,
  deleteClassification,
  type Classification,
} from '../api/classificationsApi'

export function useClassifications(appId: string, categoryId: string) {
  return useQuery({
    queryKey: ['classifications', appId, categoryId],
    queryFn: () => listClassifications(appId, categoryId),
    enabled: !!appId && !!categoryId,
    staleTime: 30_000,
  })
}

export function useCreateClassification(appId: string, categoryId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (formData: FormData) => createClassification(appId, categoryId, formData),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['classifications', appId, categoryId] })
    },
  })
}

export function useUpdateClassification(appId: string, categoryId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ classificationId, formData }: { classificationId: string; formData: FormData }) =>
      updateClassification(appId, categoryId, classificationId, formData),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['classifications', appId, categoryId] })
    },
  })
}

export function useDeleteClassification(appId: string, categoryId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (classificationId: string) => deleteClassification(appId, categoryId, classificationId),
    onMutate: async (classificationId) => {
      await queryClient.cancelQueries({ queryKey: ['classifications', appId, categoryId] })
      const previous = queryClient.getQueryData<Classification[]>(['classifications', appId, categoryId])
      queryClient.setQueryData<Classification[]>(
        ['classifications', appId, categoryId],
        (old = []) => old.filter((c) => c.id !== classificationId),
      )
      return { previous }
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(['classifications', appId, categoryId], context?.previous)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['classifications', appId, categoryId] })
    },
  })
}
