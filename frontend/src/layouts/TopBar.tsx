import { useTranslation } from 'react-i18next'
import { Menu, LogOut, Languages } from 'lucide-react'
import { useAuth } from '@/shared/hooks/useAuth'
import { useNavigate } from '@tanstack/react-router'
import { cn } from '@/shared/lib/utils'

interface TopBarProps {
  onMenuClick: () => void
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { t, i18n } = useTranslation()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const isArabic = i18n.language === 'ar'

  const toggleLanguage = () => {
    void i18n.changeLanguage(isArabic ? 'en' : 'ar')
  }

  const handleLogout = async () => {
    await logout()
    void navigate({ to: '/login' })
  }

  return (
    <header className="h-16 bg-brand-sidebar border-b border-brand-border flex items-center justify-between px-4 gap-4">
      {/* Left: hamburger (mobile) + title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="md:hidden p-2 rounded-lg text-brand-muted hover:text-white hover:bg-white/5 transition-colors"
          aria-label={t('topbar.openMenu')}
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-white font-semibold text-sm hidden md:block">{t('app.title')}</h1>
      </div>

      {/* Right: language toggle + logout */}
      <div className="flex items-center gap-2">
        <button
          onClick={toggleLanguage}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border',
            'border-brand-border text-brand-muted hover:text-white hover:border-brand-cyan/50',
          )}
          title={t('topbar.switchLanguage')}
        >
          <Languages className="w-3.5 h-3.5" />
          <span>{isArabic ? 'EN' : 'AR'}</span>
        </button>

        <button
          onClick={() => void handleLogout()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-brand-border text-brand-muted hover:text-red-400 hover:border-red-500/30 transition-colors"
          title={t('topbar.logout')}
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('topbar.logout')}</span>
        </button>
      </div>
    </header>
  )
}
