import { Navigate, useLocation } from '@tanstack/react-router'
import { useAuthStore } from '@/shared/store/authStore'
import type { ReactNode } from 'react'

interface ProtectedRouteProps {
  children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const location = useLocation()

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        search={{ redirect: location.pathname }}
      />
    )
  }

  return <>{children}</>
}
