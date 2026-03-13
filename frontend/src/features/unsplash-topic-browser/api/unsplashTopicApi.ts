import { api } from '@/shared/lib/axios'

export interface UnsplashTopic {
  id: string
  slug: string
  title: string
  totalPhotos: number
  coverPhoto: { urls: { thumb: string; regular: string } } | null
}

export interface UnsplashPhoto {
  id: string
  description: string | null
  width: number
  height: number
  downloads: number
  urls: { full: string; regular: string; thumb: string }
  downloadLocation: string
  photographer: { name: string; profileUrl: string }
}

export interface AppWithCategories {
  id: string
  name: string
  categories: { id: string; name: string }[]
}

export interface AssignImagePayload {
  unsplashId: string
  imageUrl: string
  thumbUrl: string
  photographerName: string
  photographerUrl: string
  description?: string
  width: number
  height: number
  categoryId: string
  isTopRated: boolean
}

export async function fetchTopics(): Promise<UnsplashTopic[]> {
  const res = await api.get<{ success: boolean; data: { topics: UnsplashTopic[] } }>(
    '/api/v1/unsplash/categories',
  )
  return res.data.data.topics
}

export async function fetchPhotosByTopic(
  category: string,
  page: number,
  perPage = 20,
): Promise<{ photos: UnsplashPhoto[]; page: number; perPage: number }> {
  const res = await api.get<{ success: boolean; data: { photos: UnsplashPhoto[]; page: number; perPage: number } }>(
    '/api/v1/unsplash/photos',
    { params: { category, page, perPage } },
  )
  return res.data.data
}

export async function searchPhotos(
  query: string,
  page: number,
  perPage = 20,
): Promise<{ photos: UnsplashPhoto[]; total: number; totalPages: number; page: number; perPage: number }> {
  const res = await api.get<{
    success: boolean
    data: { photos: UnsplashPhoto[]; total: number; totalPages: number; page: number; perPage: number }
  }>('/api/v1/unsplash/search', { params: { query, page, perPage } })
  return res.data.data
}

export async function fetchPhoto(id: string): Promise<UnsplashPhoto> {
  const res = await api.get<{ success: boolean; data: { photo: UnsplashPhoto } }>(
    `/api/v1/unsplash/photo/${id}`,
  )
  return res.data.data.photo
}

export async function triggerDownload(
  photoId: string,
  downloadLocation: string,
): Promise<{ downloadUrl: string }> {
  const res = await api.post<{ success: boolean; data: { downloadUrl: string } }>(
    `/api/v1/unsplash/download/${photoId}`,
    { downloadLocation },
  )
  return res.data.data
}

export async function fetchApps(): Promise<AppWithCategories[]> {
  const res = await api.get<{ success: boolean; data: { apps: AppWithCategories[] } }>('/api/v1/apps')
  return res.data.data.apps
}

export async function assignImage(payload: AssignImagePayload): Promise<{
  id: string
  unsplashId: string
  categoryId: string
  isTopRated: boolean
  assignedAt: string
}> {
  const res = await api.post<{
    success: boolean
    data: { id: string; unsplashId: string; categoryId: string; isTopRated: boolean; assignedAt: string }
  }>('/api/v1/content/images', payload)
  return res.data.data
}
