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
    <aside className="flex flex-col w-16 h-full bg-brand-sidebar border-e border-brand-border">
      {/* Monogram */}
      <div className="flex items-center justify-center py-4 border-b border-brand-border">
        <div className="w-8 h-8 rounded-lg bg-brand-input flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-lg leading-none">A</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 flex flex-col items-center py-4 gap-1 overflow-y-auto">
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
              aria-label={t(key)}
              className={cn(
                'flex items-center justify-center w-10 h-10 rounded-lg transition-colors',
                isActive
                  ? 'text-white'
                  : 'text-brand-inactive hover:text-white',
              )}
            >
              <Icon className="w-5 h-5" />
            </Link>
          )
        })}
      </nav>

      {/* Footer spacer */}
      <div className="py-4 border-t border-brand-border" />
    </aside>
  )
}
