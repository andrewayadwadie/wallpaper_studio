import { useTranslation } from 'react-i18next'
import { Link, useLocation } from '@tanstack/react-router'
import { cn } from '@/shared/lib/utils'
import {
  LayoutDashboard,
  Sparkles,
  Search,
  Upload,
  AppWindow,
  Bell,
} from 'lucide-react'

const NAV_ITEMS = [
  { key: 'nav.dashboard', path: '/dashboard', icon: LayoutDashboard },
  { key: 'nav.ai', path: '/dashboard/ai', icon: Sparkles },
  { key: 'nav.unsplash', path: '/dashboard/unsplash', icon: Search },
  { key: 'nav.upload', path: '/dashboard/upload', icon: Upload },
  { key: 'nav.manage', path: '/dashboard/manage', icon: AppWindow },
  { key: 'nav.notifications', path: '/dashboard/notifications', icon: Bell },
] as const

interface SidebarProps {
  onClose?: () => void
}

export function Sidebar({ onClose }: SidebarProps) {
  const { t } = useTranslation()
  const location = useLocation()

  return (
    <aside className="flex flex-col w-64 h-full bg-brand-sidebar border-e border-brand-border">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-brand-border">
        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-brand-purple to-brand-cyan flex items-center justify-center">
          <span className="text-base font-bold text-white">W</span>
        </div>
        <span className="text-white font-semibold text-sm">{t('app.title')}</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ key, path, icon: Icon }) => {
          const isActive =
            path === '/dashboard'
              ? location.pathname === '/dashboard' || location.pathname === '/dashboard/'
              : location.pathname.startsWith(path)

          return (
            <Link
              key={path}
              to={path}
              onClick={onClose}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-cyan text-brand-bg'
                  : 'text-brand-muted hover:text-white hover:bg-white/5',
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span>{t(key)}</span>
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-brand-border">
        <p className="text-xs text-brand-muted/60">{t('app.version', { version: '1.0.0' })}</p>
      </div>
    </aside>
  )
}
