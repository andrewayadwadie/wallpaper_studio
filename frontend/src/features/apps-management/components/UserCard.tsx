import { useTranslation } from 'react-i18next'
import { Pencil, Trash2, Crown, User } from 'lucide-react'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import type { AppUser } from '../api/appUsersApi'

interface UserCardProps {
  user: AppUser
  onEdit: (user: AppUser) => void
  onDelete: (user: AppUser) => void
}

export function UserCard({ user, onEdit, onDelete }: UserCardProps) {
  const { t } = useTranslation()

  const isPremium = user.userType === 'PREMIUM'

  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-brand-sidebar/50 border border-white/5 hover:border-white/10 transition-colors">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className={`flex items-center justify-center w-8 h-8 rounded-full ${isPremium ? 'bg-yellow-500/20' : 'bg-white/10'}`}>
          {isPremium ? (
            <Crown className="w-4 h-4 text-yellow-400" />
          ) : (
            <User className="w-4 h-4 text-brand-muted" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-white truncate">
              {user.name || '\u2014'}
            </span>
            <Badge
              variant="outline"
              className={isPremium
                ? 'border-yellow-500/30 text-yellow-400 text-[10px] px-1.5 py-0'
                : 'border-white/10 text-brand-muted text-[10px] px-1.5 py-0'
              }
            >
              {isPremium ? t('manage.users.premium') : t('manage.users.guest')}
            </Badge>
          </div>
          <div className="flex items-center gap-3 text-xs text-brand-muted mt-0.5">
            <span className="truncate">{user.email || '\u2014'}</span>
            <span className="text-white/20">|</span>
            <span className="truncate">{user.deviceId}</span>
            <span className="text-white/20">|</span>
            <span>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(user.createdAt))}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 ml-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-brand-muted hover:text-white hover:bg-white/10"
          onClick={() => onEdit(user)}
        >
          <Pencil className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-brand-muted hover:text-red-400 hover:bg-red-500/10"
          onClick={() => onDelete(user)}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  )
}
