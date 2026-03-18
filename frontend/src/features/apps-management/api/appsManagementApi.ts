import { api as axiosInstance } from '@/shared/lib/axios'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AppSummary {
  id: string
  name: string
  description: string | null
  platform: 'android' | 'ios' | 'both'
  about: string | null
  privacyPolicy: string | null
  termsOfUse: string | null
  androidShareLink: string | null
  iphoneShareLink: string | null
  contactEmail: string | null
  createdAt: string
  updatedAt: string
  _count: { categories: number }
}

/** CategoryType as returned by the API (Prisma enum, uppercase) */
export type CategoryType = 'IMAGES' | 'VIDEOS' | 'IMAGE_CLASSIFICATION'

/** CategoryType as accepted by the create endpoint (lowercase snake_case) */
export type CategoryTypeInput = 'images' | 'videos' | 'image_classification'

export interface CategorySummary {
  id: string
  name: string
  displayOrder: number
  type: CategoryType
  appId: string
  createdAt: string
  updatedAt: string
  _count: { imageAssignments: number; uploadedImages?: number }
}

export interface AppDetail extends AppSummary {
  categories: CategorySummary[]
}

export interface ImageSummary {
  id: string
  unsplashId: string
  thumbUrl: string
  imageUrl: string
  photographerName: string
  photographerUrl: string
  description: string | null
  isTopRated: boolean
  width: number
  height: number
  assignedAt: string
  source?: 'unsplash' | 'ai' | 'upload'
  mediaType?: 'IMAGE' | 'VIDEO'
}

export interface PaginatedImages {
  images: ImageSummary[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// ─── Apps API ─────────────────────────────────────────────────────────────────

export async function listApps(): Promise<AppSummary[]> {
  const res = await axiosInstance.get<{ success: boolean; data: { apps: AppSummary[] } }>('/api/v1/apps')
  return res.data.data.apps
}

export async function getApp(id: string): Promise<AppDetail> {
  const res = await axiosInstance.get<{ success: boolean; data: { app: AppDetail } }>(`/api/v1/apps/${id}`)
  return res.data.data.app
}

export async function createApp(body: {
  name: string
  description?: string
  platform: 'android' | 'ios' | 'both'
  about?: string
  privacyPolicy?: string
  termsOfUse?: string
  androidShareLink?: string
  iphoneShareLink?: string
  contactEmail?: string
}): Promise<AppSummary> {
  const res = await axiosInstance.post<{ success: boolean; data: { app: AppSummary } }>('/api/v1/apps', body)
  return res.data.data.app
}

export async function updateApp(
  id: string,
  body: {
    name?: string
    description?: string
    platform?: 'android' | 'ios' | 'both'
    about?: string
    privacyPolicy?: string
    termsOfUse?: string
    androidShareLink?: string
    iphoneShareLink?: string
    contactEmail?: string
  },
): Promise<AppSummary> {
  const res = await axiosInstance.patch<{ success: boolean; data: { app: AppSummary } }>(`/api/v1/apps/${id}`, body)
  return res.data.data.app
}

export async function deleteApp(id: string): Promise<void> {
  await axiosInstance.delete(`/api/v1/apps/${id}`)
}

// ─── Categories API ───────────────────────────────────────────────────────────

export async function listCategories(appId: string, type?: CategoryType): Promise<CategorySummary[]> {
  const res = await axiosInstance.get<{ success: boolean; data: { categories: CategorySummary[] } }>(
    `/api/v1/apps/${appId}/categories`,
    ...(type ? [{ params: { type } }] : []),
  )
  return res.data.data.categories
}

export async function createCategory(
  appId: string,
  body: { name: string; displayOrder: number; type?: CategoryTypeInput },
): Promise<CategorySummary> {
  const res = await axiosInstance.post<{ success: boolean; data: { category: CategorySummary } }>(
    `/api/v1/apps/${appId}/categories`,
    body,
  )
  return res.data.data.category
}

export async function updateCategory(
  appId: string,
  categoryId: string,
  body: { name?: string; displayOrder?: number },
): Promise<CategorySummary> {
  const res = await axiosInstance.patch<{ success: boolean; data: { category: CategorySummary } }>(
    `/api/v1/apps/${appId}/categories/${categoryId}`,
    body,
  )
  return res.data.data.category
}

export async function deleteCategory(appId: string, categoryId: string): Promise<void> {
  await axiosInstance.delete(`/api/v1/apps/${appId}/categories/${categoryId}`)
}

// ─── Images API ───────────────────────────────────────────────────────────────

export async function getCategoryImages(
  appId: string,
  categoryId: string,
  page = 1,
  limit = 20,
): Promise<PaginatedImages> {
  const res = await axiosInstance.get<{ success: boolean; data: PaginatedImages }>(
    `/api/v1/apps/${appId}/categories/${categoryId}/images`,
    { params: { page, limit } },
  )
  return res.data.data
}

export async function updateImage(
  imageId: string,
  body: { isTopRated?: boolean; categoryId?: string },
): Promise<ImageSummary> {
  const res = await axiosInstance.patch<{ success: boolean; data: { image: ImageSummary } }>(
    `/api/v1/content/images/${imageId}`,
    body,
  )
  return res.data.data.image
}

export async function deleteImage(imageId: string): Promise<void> {
  await axiosInstance.delete(`/api/v1/content/images/${imageId}`)
}
