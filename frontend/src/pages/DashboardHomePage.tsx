import { Suspense } from 'react'
import { WelcomeHome } from '@/features/dashboard/components/WelcomeHome'
import { SkeletonHomePage } from '@/shared/components/Skeleton'

export default function DashboardHomePage() {
  return (
    <Suspense fallback={<SkeletonHomePage />}>
      <WelcomeHome />
    </Suspense>
  )
}
