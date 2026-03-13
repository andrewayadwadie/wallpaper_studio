import { useTranslation } from 'react-i18next'
import { Menu, LogOut, Search } from 'lucide-react'
import { useAuth } from '@/shared/hooks/useAuth'
import { useNavigate } from '@tanstack/react-router'
import { useAuthStore } from '@/shared/store/authStore'

interface TopBarProps {
  onMenuClick: () => void
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { t, i18n } = useTranslation()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const isArabic = i18n.language === 'ar'

  const toggleLanguage = () => {
    void i18n.changeLanguage(isArabic ? 'en' : 'ar')
  }

  const handleLogout = async () => {
    await logout()
    void navigate({ to: '/login' })
  }

  const userEmail = user?.email ?? ''
  const userInitials = userEmail.charAt(0).toUpperCase() || 'A'
  const displayName = userEmail.split('@')[0] ?? ''

  return (
    <header className="h-14 bg-brand-sidebar border-b border-brand-border flex items-center px-4 gap-4">
      {/* Left: Brand */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Mobile hamburger */}
        <button
          onClick={onMenuClick}
          className="md:hidden p-1.5 text-brand-muted hover:text-white"
          aria-label={t('topbar.openMenu')}
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden md:flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand-input flex items-center justify-center">
            <span className="text-white font-bold text-lg leading-none">A</span>
          </div>
          <span className="text-white font-bold text-[22px] tracking-tight">{t('brand.name')}</span>
        </div>
      </div>

      {/* Center: Search */}
      <div className="flex-1 flex justify-center">
        <div className="relative w-full max-w-sm">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted pointer-events-none" />
          <input
            type="text"
            placeholder={t('topBar.searchPlaceholder')}
            className="w-full h-9 bg-brand-input rounded-full ps-9 pe-4 text-sm text-white placeholder:text-brand-inactive focus:outline-none focus:ring-1 focus:ring-brand-cyan/30"
            readOnly
          />
        </div>
      </div>

      {/* Right: User + Language + Logout */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <button
          onClick={toggleLanguage}
          className="text-brand-muted hover:text-white text-xs font-medium hidden sm:block"
          title={t('topbar.switchLanguage')}
        >
          {isArabic ? 'EN' : 'AR'}
        </button>

        <button
          onClick={() => void handleLogout()}
          className="text-brand-muted hover:text-brand-accent-red transition-colors hidden sm:block"
          title={t('topbar.logout')}
        >
          <LogOut className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-brand-accent-purple flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
            {userInitials}
          </div>
          <div className="hidden lg:flex flex-col leading-tight">
            <span className="text-white text-[13px] font-medium">{displayName}</span>
            <span className="text-brand-muted text-[11px] truncate max-w-[180px]">{userEmail}</span>
          </div>
        </div>
      </div>
    </header>
  )
}
