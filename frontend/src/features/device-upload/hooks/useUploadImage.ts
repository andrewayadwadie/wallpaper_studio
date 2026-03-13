import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { uploadImage, type UploadResult } from '../api/uploadApi'

interface UploadVars {
  file: File
  categoryId: string
  isTopRated: boolean
}

export function useUploadImage() {
  const [progress, setProgress] = useState(0)
  const queryClient = useQueryClient()

  const mutation = useMutation<UploadResult, Error, UploadVars>({
    mutationFn: (vars) =>
      uploadImage(vars.file, vars.categoryId, vars.isTopRated, setProgress),
    onSuccess: (_data, vars) => {
      // Invalidate all image grids for this category, all category lists, and apps
      void queryClient.invalidateQueries({ queryKey: ['images', vars.categoryId] })
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
      void queryClient.invalidateQueries({ queryKey: ['apps'] })
      void queryClient.invalidateQueries({ queryKey: ['apps-with-categories'] })
    },
    onSettled: () => setProgress(0),
  })

  return {
    mutate: mutation.mutate,
    isPending: mutation.isPending,
    progress,
    data: mutation.data,
    error: mutation.error,
    reset: mutation.reset,
  }
}
