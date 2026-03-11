import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Smartphone } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import type { AppSummary } from '../api/appsManagementApi'
import { AppCard } from './AppCard'
import { AppFormModal } from './AppFormModal'

interface AppListProps {
  apps: AppSummary[] | undefined
  isLoading: boolean
  selectedAppId: string | null
  onSelect: (id: string) => void
}

export function AppList({ apps, isLoading, selectedAppId, onSelect }: AppListProps) {
  const { t } = useTranslation()
  const [createOpen, setCreateOpen] = useState(false)
  const [editApp, setEditApp] = useState<AppSummary | null>(null)

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
        <h2 className="text-sm font-semibold text-brand-muted uppercase tracking-wide">
          {t('manage.pageTitle')}
        </h2>
        <Button
          size="sm"
          onClick={() => setCreateOpen(true)}
          className="bg-brand-cyan text-brand-bg hover:bg-brand-cyan/90 gap-1"
        >
          <Plus className="h-3.5 w-3.5" />
          {t('manage.app.addNew')}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pe-1">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg bg-brand-sidebar" />
          ))
        ) : !apps?.length ? (
          <div className="flex flex-col items-center justify-center h-40 text-brand-muted gap-2">
            <Smartphone className="h-8 w-8 opacity-30" />
            <p className="text-sm">{t('manage.noAppSelected')}</p>
          </div>
        ) : (
          apps.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              isSelected={app.id === selectedAppId}
              onSelect={() => onSelect(app.id)}
              onEdit={() => setEditApp(app)}
            />
          ))
        )}
      </div>

      <AppFormModal open={createOpen} onOpenChange={setCreateOpen} />
      <AppFormModal open={!!editApp} onOpenChange={(o) => !o && setEditApp(null)} editApp={editApp} />
    </div>
  )
}
