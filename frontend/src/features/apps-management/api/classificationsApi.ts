import { api as axiosInstance } from '@/shared/lib/axios'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Classification {
  id: string
  name: string
  thumbnailUrl: string
  categoryId: string
  imageCount: number
  createdAt: string
  updatedAt: string
}

// ─── Classifications API ──────────────────────────────────────────────────────

export async function listClassifications(
  appId: string,
  categoryId: string,
): Promise<Classification[]> {
  const res = await axiosInstance.get<{ success: boolean; data: { classifications: Classification[] } }>(
    `/api/v1/apps/${appId}/categories/${categoryId}/classifications`,
  )
  return res.data.data.classifications
}

export async function createClassification(
  appId: string,
  categoryId: string,
  formData: FormData,
): Promise<Classification> {
  const res = await axiosInstance.post<{ success: boolean; data: { classification: Classification } }>(
    `/api/v1/apps/${appId}/categories/${categoryId}/classifications`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return res.data.data.classification
}

export async function updateClassification(
  appId: string,
  categoryId: string,
  classificationId: string,
  formData: FormData,
): Promise<Classification> {
  const res = await axiosInstance.patch<{ success: boolean; data: { classification: Classification } }>(
    `/api/v1/apps/${appId}/categories/${categoryId}/classifications/${classificationId}`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return res.data.data.classification
}

export async function deleteClassification(
  appId: string,
  categoryId: string,
  classificationId: string,
): Promise<void> {
  await axiosInstance.delete(
    `/api/v1/apps/${appId}/categories/${categoryId}/classifications/${classificationId}`,
  )
}
