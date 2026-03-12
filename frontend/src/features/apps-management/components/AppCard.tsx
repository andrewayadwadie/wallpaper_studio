import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pencil, Trash2 } from 'lucide-react'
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

const accentColors = [
  'bg-brand-accent-orange',
  'bg-brand-accent-blue',
  'bg-brand-accent-green',
  'bg-brand-accent-purple',
  'bg-brand-accent-red',
  'bg-brand-accent-yellow',
]

function getAccentColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return accentColors[Math.abs(hash) % accentColors.length]!
}

export function AppCard({ app, isSelected, onSelect, onEdit }: AppCardProps) {
  const { t } = useTranslation()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const deleteApp = useDeleteApp()
  const accentColor = getAccentColor(app.name)

  return (
    <>
      <div
        onClick={onSelect}
        className={`cursor-pointer rounded-lg border border-b border-brand-border p-4 transition-all ${
          isSelected
            ? 'border-brand-cyan bg-brand-cyan/5 ring-1 ring-brand-cyan'
            : 'border-brand-border bg-brand-sidebar hover:border-brand-muted/30'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            {/* 44px colored icon square */}
            <div className={`w-11 h-11 rounded-[10px] flex-shrink-0 flex items-center justify-center ${accentColor}`}>
              <span className="text-white font-bold text-lg leading-none">
                {app.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{app.name}</p>
              {app.description && (
                <p className="text-xs text-brand-muted truncate">{app.description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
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
              className="h-7 w-7 text-brand-muted hover:text-brand-accent-red"
              onClick={(e) => { e.stopPropagation(); setDeleteOpen(true) }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2 flex-wrap ps-14">
          <Badge className={`text-xs border ${platformColors[app.platform]}`}>
            {t(`manage.app.platform.${app.platform}`)}
          </Badge>
          <span className="text-xs text-brand-muted">
            {t('manage.app.categories', { count: app._count.categories })}
          </span>
        </div>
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
