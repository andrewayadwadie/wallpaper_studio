import { useTranslation } from 'react-i18next'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import type { AppUser } from '../api/appUsersApi'
import { useDeleteAppUser } from '../hooks/useDeleteAppUser'

interface UserDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: AppUser | null
  appId: string
}

export function UserDeleteDialog({ open, onOpenChange, user, appId }: UserDeleteDialogProps) {
  const { t } = useTranslation()
  const deleteMutation = useDeleteAppUser(appId)

  const handleConfirm = () => {
    if (!user) return
    deleteMutation.mutate(user.id, {
      onSuccess: () => onOpenChange(false),
    })
  }

  return (
    <DeleteConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('manage.users.deleteUser')}
      description={t('manage.users.confirmDelete')}
      onConfirm={handleConfirm}
      isLoading={deleteMutation.isPending}
    />
  )
}
