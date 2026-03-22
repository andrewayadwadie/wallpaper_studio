import { api as axiosInstance } from '@/shared/lib/axios'

export interface AppUser {
  id: string
  name: string | null
  email: string | null
  deviceId: string
  userType: 'GUEST' | 'PREMIUM'
  createdAt: string
  updatedAt: string
}

export interface AppUserListResponse {
  users: AppUser[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreateAppUserInput {
  name: string
  email?: string
  deviceId: string
  userType?: 'GUEST' | 'PREMIUM'
}

export interface UpdateAppUserInput {
  name?: string
  email?: string
  userType?: 'GUEST' | 'PREMIUM'
}

export async function listAppUsers(
  appId: string,
  params?: { page?: number; limit?: number; search?: string; type?: string },
): Promise<AppUserListResponse> {
  const res = await axiosInstance.get<{ success: boolean; data: AppUserListResponse }>(
    `/api/v1/apps/${appId}/users`,
    { params },
  )
  return res.data.data
}

export async function getAppUser(appId: string, userId: string): Promise<AppUser> {
  const res = await axiosInstance.get<{ success: boolean; data: AppUser }>(
    `/api/v1/apps/${appId}/users/${userId}`,
  )
  return res.data.data
}

export async function createAppUser(appId: string, data: CreateAppUserInput): Promise<AppUser> {
  const res = await axiosInstance.post<{ success: boolean; data: AppUser }>(
    `/api/v1/apps/${appId}/users`,
    data,
  )
  return res.data.data
}

export async function updateAppUser(appId: string, userId: string, data: UpdateAppUserInput): Promise<AppUser> {
  const res = await axiosInstance.patch<{ success: boolean; data: AppUser }>(
    `/api/v1/apps/${appId}/users/${userId}`,
    data,
  )
  return res.data.data
}

export async function deleteAppUser(appId: string, userId: string): Promise<void> {
  await axiosInstance.delete(`/api/v1/apps/${appId}/users/${userId}`)
}
