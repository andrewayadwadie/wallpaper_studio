import { Suspense } from 'react'
import { WelcomeHome } from '@/features/dashboard/components/WelcomeHome'
import { RightPanel } from '@/layouts/RightPanel'
import { SkeletonHomePage } from '@/shared/components/Skeleton'

export default function DashboardHomePage() {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">
      <Suspense fallback={<SkeletonHomePage />}>
        <WelcomeHome />
      </Suspense>
      <RightPanel />
    </div>
  )
}
