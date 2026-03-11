import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pencil, Trash2, Smartphone } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Badge } from '@/shared/components/ui/badge'
import type { AppSummary } from '../api/appsManagementApi'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import { useDeleteApp } from '../hooks/useDeleteApp'

interface AppCardProps {
  app: AppSummary
  isSelected: boolean
  onSelect: () => void
  onEdit: () => void
}

const platformColors: Record<string, string> = {
  android: 'bg-green-600/20 text-green-400 border-green-600/30',
  ios: 'bg-blue-600/20 text-blue-400 border-blue-600/30',
  both: 'bg-brand-cyan/10 text-brand-cyan border-brand-cyan/30',
}

export function AppCard({ app, isSelected, onSelect, onEdit }: AppCardProps) {
  const { t } = useTranslation()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const deleteApp = useDeleteApp()

  return (
    <>
      <div
        onClick={onSelect}
        className={`cursor-pointer rounded-lg border p-4 transition-all ${
          isSelected
            ? 'border-brand-cyan bg-brand-cyan/5 ring-1 ring-brand-cyan'
            : 'border-white/10 bg-brand-sidebar hover:border-white/20'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Smartphone className="h-4 w-4 shrink-0 text-brand-muted" />
            <span className="font-medium text-white truncate">{app.name}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-brand-muted hover:text-white"
              onClick={(e) => { e.stopPropagation(); onEdit() }}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-brand-muted hover:text-red-400"
              onClick={(e) => { e.stopPropagation(); setDeleteOpen(true) }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2 flex-wrap">
          <Badge className={`text-xs border ${platformColors[app.platform]}`}>
            {t(`manage.app.platform.${app.platform}`)}
          </Badge>
          <span className="text-xs text-brand-muted">
            {t('manage.app.categories', { count: app._count.categories })}
          </span>
        </div>

        {app.description && (
          <p className="mt-1 text-xs text-brand-muted line-clamp-2">{app.description}</p>
        )}
      </div>

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('manage.app.deleteApp')}
        description={
          app._count.categories > 0
            ? t('manage.app.deleteAppConfirmWithCount', {
                categories: app._count.categories,
                images: '?',
              })
            : t('manage.app.deleteAppConfirm')
        }
        onConfirm={() => {
          deleteApp.mutate(app.id, { onSuccess: () => setDeleteOpen(false) })
        }}
        isLoading={deleteApp.isPending}
      />
    </>
  )
}
