import { api } from '../lib/axios'
import { useAuthStore } from '../store/authStore'

interface LoginResponse {
  success: boolean
  data: {
    accessToken: string
    user: { id: string; email: string; role: 'ADMIN' }
  }
  message: string
}

interface LoginError {
  success: false
  data: { lockedUntil?: string; remainingSeconds?: number } | null
  message: string
}

export function useAuth() {
  const { setAuth, clearAuth } = useAuthStore()

  const login = async (email: string, password: string): Promise<void> => {
    const response = await api.post<LoginResponse>('/api/v1/auth/login', { email, password })
    const { accessToken, user } = response.data.data
    setAuth(user, accessToken)
  }

  const logout = async (): Promise<void> => {
    try {
      await api.post('/api/v1/auth/logout')
    } finally {
      clearAuth()
    }
  }

  return { login, logout }
}

export type { LoginError }
