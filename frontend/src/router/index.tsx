import {
  createRouter,
  createRoute,
  createRootRoute,
  redirect,
} from '@tanstack/react-router'
import { lazy, Suspense } from 'react'
import { ProtectedRoute } from '@/shared/components/ProtectedRoute'
import { useAuthStore } from '@/shared/store/authStore'
import DashboardLayout from '@/layouts/DashboardLayout'

const LoginPage = lazy(() => import('@/pages/LoginPage'))
const DashboardHomePage = lazy(() => import('@/pages/DashboardHomePage'))
const AiGeneratePage = lazy(() => import('@/pages/AiGeneratePage'))
const UnsplashTopicBrowserPage = lazy(() => import('@/pages/UnsplashTopicBrowserPage'))
const AppsManagementPage = lazy(() => import('@/pages/AppsManagementPage').then(m => ({ default: m.AppsManagementPageComponent })))
const DeviceUploadPage = lazy(() => import('@/pages/DeviceUploadPage'))
const PlaceholderPage = lazy(() => import('@/pages/PlaceholderPage'))

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-brand-bg">
    <div className="w-8 h-8 border-2 border-brand-cyan/30 border-t-brand-cyan rounded-full animate-spin" />
  </div>
)

const rootRoute = createRootRoute()

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/dashboard' })
  },
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: () => {
    const isAuthenticated = useAuthStore.getState().isAuthenticated
    if (isAuthenticated) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: () => (
    <Suspense fallback={<PageLoader />}>
      <LoginPage />
    </Suspense>
  ),
})

const dashboardLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dashboard',
  beforeLoad: () => {
    const isAuthenticated = useAuthStore.getState().isAuthenticated
    if (!isAuthenticated) {
      throw redirect({ to: '/login' })
    }
  },
  component: () => (
    <ProtectedRoute>
      <DashboardLayout />
    </ProtectedRoute>
  ),
})

const dashboardIndexRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/',
  component: () => (
    <Suspense fallback={<PageLoader />}>
      <DashboardHomePage />
    </Suspense>
  ),
})

const aiRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/ai',
  component: () => (
    <Suspense fallback={<PageLoader />}>
      <AiGeneratePage />
    </Suspense>
  ),
})

const unsplashRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/unsplash',
  component: () => (
    <Suspense fallback={<PageLoader />}>
      <UnsplashTopicBrowserPage />
    </Suspense>
  ),
})

const uploadRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/upload',
  component: () => (
    <Suspense fallback={<PageLoader />}>
      <DeviceUploadPage />
    </Suspense>
  ),
})

const manageRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/manage',
  component: () => (
    <Suspense fallback={<PageLoader />}>
      <AppsManagementPage />
    </Suspense>
  ),
})

const notificationsRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/notifications',
  component: () => (
    <Suspense fallback={<PageLoader />}>
      <PlaceholderPage name="Notifications" />
    </Suspense>
  ),
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  dashboardLayoutRoute.addChildren([
    dashboardIndexRoute,
    aiRoute,
    unsplashRoute,
    uploadRoute,
    manageRoute,
    notificationsRoute,
  ]),
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
