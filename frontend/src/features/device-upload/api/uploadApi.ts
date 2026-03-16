import { api as axiosInstance } from '@/shared/lib/axios'

export interface UploadResult {
  id: string
  storageUrl: string
  thumbUrl: string
  mimeType: string
  sizeBytes: number
  isTopRated: boolean
  categoryId: string
  createdAt: string
}

export async function uploadImage(
  file: File,
  categoryId: string,
  isTopRated: boolean,
  onProgress: (percent: number) => void,
  options?: {
    mediaType?: 'image' | 'video'
    classificationId?: string
  },
): Promise<UploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('categoryId', categoryId)
  formData.append('isTopRated', isTopRated.toString())

  if (options?.mediaType) {
    formData.append('mediaType', options.mediaType)
  }
  if (options?.classificationId) {
    formData.append('classificationId', options.classificationId)
  }

  const res = await axiosInstance.post<{ success: boolean; data: UploadResult }>(
    '/api/v1/content/upload',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => onProgress(Math.round((e.loaded * 100) / (e.total ?? 1))),
    },
  )
  return res.data.data
}
