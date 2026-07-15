import axios from 'axios'
import { useAuthStore } from '../store/authStore'

// Unset in production builds so requests go same-origin (see spec FR-011).
const BASE_URL = import.meta.env['VITE_API_URL'] ?? ''

export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // sends httpOnly refreshToken cookie
  headers: { 'Content-Type': 'application/json' },
})

// --- Request interceptor: attach Bearer token ---
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
})

// --- Response interceptor: silent refresh on 401 ---
let isRefreshing = false
let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (err: unknown) => void
}> = []

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((p) => {
    if (error) {
      p.reject(error)
    } else if (token) {
      p.resolve(token)
    }
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const axiosError = error as import('axios').AxiosError
    const originalRequest = axiosError.config as import('axios').InternalAxiosRequestConfig & {
      _retry?: boolean
    }

    // Only attempt refresh on 401, and not on the refresh endpoint itself
    if (
      axiosError.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      if (isRefreshing) {
        // Queue concurrent requests while refresh is in-flight
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token) => {
              originalRequest.headers['Authorization'] = `Bearer ${token}`
              resolve(api(originalRequest))
            },
            reject,
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const { data } = await api.post<{ success: boolean; data: { accessToken: string } }>(
          '/api/v1/auth/refresh',
        )
        const newToken = data.data.accessToken
        useAuthStore.getState().setAccessToken(newToken)
        processQueue(null, newToken)
        originalRequest.headers['Authorization'] = `Bearer ${newToken}`
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        useAuthStore.getState().clearAuth()
        window.location.href = '/login'
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  },
)
