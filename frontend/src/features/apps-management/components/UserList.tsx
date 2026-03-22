import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { useAppUsers } from '../hooks/useAppUsers'
import { UserCard } from './UserCard'
import { UserFormModal } from './UserFormModal'
import { UserDeleteDialog } from './UserDeleteDialog'
import type { AppUser } from '../api/appUsersApi'

interface UserListProps {
  appId: string
}

export function UserList({ appId }: UserListProps) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('ALL')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<AppUser | null>(null)
  const [deletingUser, setDeletingUser] = useState<AppUser | null>(null)

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  // Reset page when filters change
  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, typeFilter])

  const queryParams = useMemo(() => ({
    page,
    search: debouncedSearch || undefined,
    type: typeFilter !== 'ALL' ? typeFilter : undefined,
  }), [page, debouncedSearch, typeFilter])

  const { data, isLoading } = useAppUsers(appId, queryParams)

  const users = data?.users ?? []
  const pagination = data?.pagination

  const handleEdit = (user: AppUser) => {
    setEditingUser(user)
    setFormOpen(true)
  }

  const handleDelete = (user: AppUser) => {
    setDeletingUser(user)
  }

  const handleAddNew = () => {
    setEditingUser(null)
    setFormOpen(true)
  }

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-white">{t('manage.users.title')}</h3>
          {pagination && (
            <p className="text-xs text-brand-muted mt-0.5">
              {t('manage.users.userCount', { count: pagination.total })}
            </p>
          )}
        </div>
        <Button size="sm" onClick={handleAddNew} className="bg-brand-cyan text-brand-bg hover:bg-brand-cyan/90">
          <Plus className="w-4 h-4 mr-1" />
          {t('manage.users.addUser')}
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('manage.users.searchPlaceholder')}
            className="bg-brand-sidebar border-white/10 pl-9 h-9 text-sm"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="bg-brand-sidebar border-white/10 w-32 h-9 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-brand-card border-white/10">
            <SelectItem value="ALL">{t('manage.users.allTypes')}</SelectItem>
            <SelectItem value="GUEST">{t('manage.users.guest')}</SelectItem>
            <SelectItem value="PREMIUM">{t('manage.users.premium')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* User list */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-6 h-6 border-2 border-brand-cyan border-t-transparent rounded-full animate-spin" />
        </div>
      ) : users.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <p className="text-sm text-brand-muted">{t('manage.users.noUsers')}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {users.map((user) => (
            <UserCard key={user.id} user={user} onEdit={handleEdit} onDelete={handleDelete} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="text-brand-muted hover:text-white"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            {t('manage.users.previous', 'Previous')}
          </Button>
          <span className="text-xs text-brand-muted">
            {page} / {pagination.totalPages}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="text-brand-muted hover:text-white"
          >
            {t('manage.users.next', 'Next')}
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      )}

      {/* Modals */}
      <UserFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        appId={appId}
        editUser={editingUser}
      />
      <UserDeleteDialog
        open={!!deletingUser}
        onOpenChange={(open) => { if (!open) setDeletingUser(null) }}
        user={deletingUser}
        appId={appId}
      />
    </div>
  )
}
