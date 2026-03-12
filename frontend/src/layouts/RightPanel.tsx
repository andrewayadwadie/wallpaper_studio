import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { listApps } from '@/features/apps-management/api/appsManagementApi'
import type { AppSummary } from '@/features/apps-management/api/appsManagementApi'

export function RightPanel() {
  const { t } = useTranslation()
  const { data: apps = [] } = useQuery({
    queryKey: ['apps'],
    queryFn: listApps,
    staleTime: 30_000,
  })

  const featured = apps.slice(0, 3)

  return (
    <aside className="flex flex-col gap-4">
      {/* Section header */}
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-white">{t('home.featured', 'Featured')}</h2>
        <Link
          to="/dashboard/manage"
          className="text-[12px] text-brand-muted hover:text-white transition-colors"
        >
          {t('home.seeAll', 'See All')}
        </Link>
      </div>

      {/* Cards */}
      {featured.length === 0 ? (
        <div className="rounded-xl bg-brand-card border border-brand-border aspect-[4/3] flex items-center justify-center">
          <span className="text-brand-muted text-sm">{t('home.noApps', 'No apps yet')}</span>
        </div>
      ) : (
        featured.map((app) => (
          <FeaturedCard key={app.id} app={app} />
        ))
      )}
    </aside>
  )
}

function FeaturedCard({ app }: { app: AppSummary }) {
  const { t } = useTranslation()
  return (
    <Link
      to="/dashboard/manage"
      className="block rounded-xl overflow-hidden bg-brand-card border border-brand-border hover:border-brand-muted transition-colors group"
    >
      <div className="relative aspect-[4/3] bg-brand-sidebar flex items-center justify-center">
        {/* App icon placeholder */}
        <div className="w-12 h-12 rounded-[10px] bg-brand-accent-purple flex items-center justify-center">
          <span className="text-white font-bold text-lg">{app.name.charAt(0).toUpperCase()}</span>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute bottom-0 start-0 end-0 p-3">
          <p className="text-white text-xs font-medium leading-tight truncate">{app.name}</p>
          <p className="text-brand-muted text-[11px] mt-0.5">
            {app._count.categories} {t('home.categories', 'categories')}
          </p>
        </div>
      </div>
    </Link>
  )
}
