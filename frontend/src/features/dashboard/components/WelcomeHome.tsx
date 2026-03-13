import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { Sparkles, Search, Upload, AppWindow, Bell } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { LucideIcon } from 'lucide-react'

interface FeatureCard {
  titleKey: string
  descKey: string
  icon: LucideIcon
  path: string
}

const FEATURE_CARDS: FeatureCard[] = [
  {
    titleKey: 'features.ai.title',
    descKey: 'features.ai.description',
    icon: Sparkles,
    path: '/dashboard/ai',
  },
  {
    titleKey: 'features.unsplash.title',
    descKey: 'features.unsplash.description',
    icon: Search,
    path: '/dashboard/unsplash',
  },
  {
    titleKey: 'features.upload.title',
    descKey: 'features.upload.description',
    icon: Upload,
    path: '/dashboard/upload',
  },
  {
    titleKey: 'features.manage.title',
    descKey: 'features.manage.description',
    icon: AppWindow,
    path: '/dashboard/manage',
  },
  {
    titleKey: 'features.notifications.title',
    descKey: 'features.notifications.description',
    icon: Bell,
    path: '/dashboard/notifications',
  },
]

export function WelcomeHome() {
  const { t } = useTranslation()

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white">
          {t('home.title')}
        </h2>
        <p className="text-brand-muted mt-1 text-sm">{t('home.subtitle')}</p>
      </div>

      {/* Section header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[15px] font-semibold text-white">{t('nav.dashboard')}</h3>
      </div>

      {/* Feature shortcut cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FEATURE_CARDS.map(({ titleKey, descKey, icon: Icon, path }) => (
          <Link
            key={path}
            to={path}
            className={cn(
              'group relative bg-brand-card rounded-2xl p-5 border border-brand-border',
              'hover:border-brand-cyan/30 transition-all duration-200 hover:-translate-y-0.5',
            )}
          >
            {/* Icon */}
            <div className="w-10 h-10 rounded-xl bg-brand-card border border-brand-border flex items-center justify-center mb-4">
              <Icon className="w-5 h-5 text-brand-cyan" />
            </div>

            {/* Text */}
            <h3 className="text-white font-semibold text-sm mb-1 group-hover:text-brand-cyan transition-colors">
              {t(titleKey)}
            </h3>
            <p className="text-brand-muted text-xs leading-relaxed">{t(descKey)}</p>

            {/* Arrow indicator */}
            <div className="absolute top-4 end-4 text-brand-muted/40 group-hover:text-brand-cyan/60 transition-colors">
              →
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
