import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { Sparkles, Search, Upload, AppWindow, Bell } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

const FEATURE_CARDS = [
  {
    titleKey: 'features.ai.title',
    descKey: 'features.ai.description',
    icon: Sparkles,
    path: '/dashboard/ai',
    gradient: 'from-purple-600 to-brand-cyan',
  },
  {
    titleKey: 'features.unsplash.title',
    descKey: 'features.unsplash.description',
    icon: Search,
    path: '/dashboard/unsplash',
    gradient: 'from-blue-600 to-cyan-400',
  },
  {
    titleKey: 'features.upload.title',
    descKey: 'features.upload.description',
    icon: Upload,
    path: '/dashboard/upload',
    gradient: 'from-brand-purple to-pink-500',
  },
  {
    titleKey: 'features.manage.title',
    descKey: 'features.manage.description',
    icon: AppWindow,
    path: '/dashboard/manage',
    gradient: 'from-teal-600 to-brand-cyan',
  },
  {
    titleKey: 'features.notifications.title',
    descKey: 'features.notifications.description',
    icon: Bell,
    path: '/dashboard/notifications',
    gradient: 'from-orange-500 to-yellow-400',
  },
] as const

export function WelcomeHome() {
  const { t } = useTranslation()

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white">{t('home.title')}</h2>
        <p className="text-brand-muted mt-1 text-sm">{t('home.subtitle')}</p>
      </div>

      {/* Feature shortcut cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FEATURE_CARDS.map(({ titleKey, descKey, icon: Icon, path, gradient }) => (
          <Link
            key={path}
            to={path}
            className={cn(
              'group relative bg-brand-card rounded-2xl p-5 border border-brand-border',
              'hover:border-brand-cyan/30 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-cyan/5',
            )}
          >
            {/* Icon */}
            <div
              className={cn(
                'w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center mb-4',
                gradient,
              )}
            >
              <Icon className="w-5 h-5 text-white" />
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
