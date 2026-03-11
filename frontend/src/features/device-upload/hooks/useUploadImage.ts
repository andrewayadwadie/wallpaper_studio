import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { uploadImage, type UploadResult } from '../api/uploadApi'

interface UploadVars {
  file: File
  categoryId: string
  isTopRated: boolean
}

export function useUploadImage() {
  const [progress, setProgress] = useState(0)

  const mutation = useMutation<UploadResult, Error, UploadVars>({
    mutationFn: (vars) =>
      uploadImage(vars.file, vars.categoryId, vars.isTopRated, setProgress),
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
