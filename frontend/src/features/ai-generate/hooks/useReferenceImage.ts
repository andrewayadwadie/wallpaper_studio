import { useState, useCallback } from 'react'
import { api } from '@/shared/lib/axios'

interface ReferenceImageState {
  referenceId: string | null
  previewUrl: string | null
  isUploading: boolean
  error: string | null
}

interface ReferenceUploadResponse {
  referenceId: string
  previewUrl: string
  mimeType: string
  size: number | null
}

export function useReferenceImage() {
  const [state, setState] = useState<ReferenceImageState>({
    referenceId: null,
    previewUrl: null,
    isUploading: false,
    error: null,
  })

  const uploadFile = useCallback(async (file: File) => {
    setState((prev) => ({ ...prev, isUploading: true, error: null }))

    try {
      const formData = new FormData()
      formData.append('file', file)

      const { data } = await api.post<{ success: boolean; data: ReferenceUploadResponse }>(
        '/api/v1/ai/reference-upload',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )

      setState({
        referenceId: data.data.referenceId,
        previewUrl: data.data.previewUrl,
        isUploading: false,
        error: null,
      })
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isUploading: false,
        error: err instanceof Error ? err.message : 'Upload failed',
      }))
    }
  }, [])

  const submitUrl = useCallback(async (url: string) => {
    setState((prev) => ({ ...prev, isUploading: true, error: null }))

    try {
      const { data } = await api.post<{ success: boolean; data: ReferenceUploadResponse }>(
        '/api/v1/ai/reference-url',
        { url },
      )

      setState({
        referenceId: data.data.referenceId,
        previewUrl: data.data.previewUrl,
        isUploading: false,
        error: null,
      })
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isUploading: false,
        error: err instanceof Error ? err.message : 'URL submission failed',
      }))
    }
  }, [])

  const clear = useCallback(() => {
    setState({
      referenceId: null,
      previewUrl: null,
      isUploading: false,
      error: null,
    })
  }, [])

  return { ...state, uploadFile, submitUrl, clear }
}
