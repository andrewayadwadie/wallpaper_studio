import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import aiApi, { type GenerateImageRequest, type GeneratedImageData } from '../api/aiApi'

export function useGenerateImage() {
  const queryClient = useQueryClient()

  return useMutation<GeneratedImageData, Error, GenerateImageRequest>({
    mutationFn: (dto) => aiApi.generateImage(dto),
    onSuccess: () => {
      // Invalidate quota and history after successful generation
      void queryClient.invalidateQueries({ queryKey: ['ai-quota'] })
      void queryClient.invalidateQueries({ queryKey: ['ai-history'] })
    },
  })
}

export function useAiFormData() {
  const stylesQuery = useQuery({
    queryKey: ['ai-styles'],
    queryFn: () => aiApi.getStyles(),
    staleTime: Infinity, // Styles are static
  })

  const sizesQuery = useQuery({
    queryKey: ['ai-sizes'],
    queryFn: () => aiApi.getSizes(),
    staleTime: Infinity,
  })

  const providersQuery = useQuery({
    queryKey: ['ai-providers'],
    queryFn: () => aiApi.getProviders(),
    staleTime: Infinity,
  })

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => aiApi.getCategories(),
    staleTime: 5 * 60 * 1000, // 5 min
  })

  const quotaQuery = useQuery({
    queryKey: ['ai-quota'],
    queryFn: () => aiApi.getQuota(),
    refetchInterval: 30_000, // Refresh every 30s
  })

  return {
    styles: stylesQuery.data ?? [],
    sizes: sizesQuery.data ?? [],
    providers: providersQuery.data ?? [],
    categories: categoriesQuery.data ?? [],
    quota: quotaQuery.data,
    isLoading:
      stylesQuery.isLoading ||
      sizesQuery.isLoading ||
      providersQuery.isLoading ||
      categoriesQuery.isLoading,
  }
}
