import { api } from '@/shared/lib/axios'

export interface GenerateImageRequest {
  prompt: string
  style: string
  size: string
  provider: string
  category?: string
}

export interface GeneratedImageData {
  id: string
  cloudinaryUrl: string
  prompt: string
  style: string
  size: string
  provider: string
  createdAt: string
  cached: boolean
}

export interface QuotaData {
  used: number
  limit: number
  remaining: number
  resetsAt: string
  warning: boolean
}

export interface StyleItem {
  id: string
  label: string
  emoji: string
  category: string
}

export interface SizeItem {
  id: string
  label: string
  width: number
  height: number
  aspectRatio: string
}

export interface ProviderItem {
  id: string
  label: string
  available: boolean
}

export interface HistoryItem {
  id: string
  cloudinaryUrl: string
  prompt: string
  style: string
  size: string
  provider: string
  createdAt: string
}

export interface HistoryData {
  items: HistoryItem[]
  total: number
  page: number
  limit: number
}

export interface SaveToAppRequest {
  generatedImageId: string
  appId: string
  categoryId: string
  topRated: boolean
}

const aiApi = {
  async generateImage(dto: GenerateImageRequest): Promise<GeneratedImageData> {
    const { data } = await api.post<{ success: boolean; data: GeneratedImageData }>(
      '/api/v1/ai/generate',
      dto,
    )
    return data.data
  },

  async getStyles(): Promise<StyleItem[]> {
    const { data } = await api.get<{ success: boolean; data: StyleItem[] }>('/api/v1/ai/styles')
    return data.data
  },

  async getSizes(): Promise<SizeItem[]> {
    const { data } = await api.get<{ success: boolean; data: SizeItem[] }>('/api/v1/ai/sizes')
    return data.data
  },

  async getProviders(): Promise<ProviderItem[]> {
    const { data } = await api.get<{ success: boolean; data: ProviderItem[] }>(
      '/api/v1/ai/providers',
    )
    return data.data
  },

  async getQuota(): Promise<QuotaData> {
    const { data } = await api.get<{ success: boolean; data: QuotaData }>('/api/v1/ai/quota')
    return data.data
  },

  async getHistory(page = 1, limit = 20): Promise<HistoryData> {
    const { data } = await api.get<{ success: boolean; data: HistoryData }>('/api/v1/ai/history', {
      params: { page, limit },
    })
    return data.data
  },

  async saveToApp(dto: SaveToAppRequest): Promise<void> {
    await api.post('/api/v1/content/images', dto)
  },

  async getApps(): Promise<{ id: string; name: string }[]> {
    const { data } = await api.get<{ success: boolean; data: { apps: { id: string; name: string }[] } }>(
      '/api/v1/apps',
    )
    return data.data.apps
  },

  async getCategoriesForApp(appId: string): Promise<{ id: string; name: string }[]> {
    const { data } = await api.get<{
      success: boolean
      data: { categories: { id: string; name: string }[] }
    }>(`/api/v1/apps/${appId}/categories`)
    return data.data.categories
  },
}

export default aiApi
