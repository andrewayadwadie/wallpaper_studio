import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Layers, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Badge } from '@/shared/components/ui/badge'
import { useClassifications, useDeleteClassification } from '../hooks/useClassifications'
import type { Classification } from '../api/classificationsApi'
import { ClassificationFormModal } from './ClassificationFormModal'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'

interface ClassificationListProps {
  appId: string
  categoryId: string
}

export function ClassificationList({ appId, categoryId }: ClassificationListProps) {
  const { t } = useTranslation()
  const { data: classifications, isLoading } = useClassifications(appId, categoryId)
  const deleteClassification = useDeleteClassification(appId, categoryId)

  const [createOpen, setCreateOpen] = useState(false)
  const [editClassification, setEditClassification] = useState<Classification | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Classification | null>(null)

  return (
    <div className="pt-3">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
          {t('manage.classification.title')}
        </h3>
        <Button
          size="sm"
          onClick={() => setCreateOpen(true)}
          className="bg-brand-purple text-white hover:bg-brand-purple/90 gap-1 h-7 text-xs"
        >
          <Plus className="h-3 w-3" />
          {t('manage.classification.add')}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-md bg-brand-card" />
          ))}
        </div>
      ) : !classifications?.length ? (
        <div className="flex flex-col items-center justify-center h-20 text-brand-muted gap-1">
          <Layers className="h-5 w-5 opacity-30" />
          <p className="text-xs">{t('manage.classification.empty')}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {classifications.map((cls) => (
            <div
              key={cls.id}
              className="flex items-center gap-3 p-2 rounded-md bg-brand-card border border-white/5"
            >
              {cls.thumbnailUrl ? (
                <img
                  src={cls.thumbnailUrl}
                  alt={cls.name}
                  className="h-10 w-10 rounded object-cover shrink-0"
                />
              ) : (
                <div className="h-10 w-10 rounded bg-brand-sidebar flex items-center justify-center shrink-0">
                  <Layers className="h-4 w-4 text-brand-muted" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-white truncate block">{cls.name}</span>
                <Badge className="text-[10px] bg-brand-sidebar border-white/10 text-brand-muted mt-0.5">
                  {t('manage.classification.imageCount', { count: cls.imageCount })}
                </Badge>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-brand-muted hover:text-white"
                  onClick={() => setEditClassification(cls)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-brand-muted hover:text-red-400"
                  onClick={() => setDeleteTarget(cls)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ClassificationFormModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        appId={appId}
        categoryId={categoryId}
      />

      <ClassificationFormModal
        open={!!editClassification}
        onOpenChange={(o) => !o && setEditClassification(null)}
        appId={appId}
        categoryId={categoryId}
        editClassification={editClassification}
      />

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={t('manage.classification.delete')}
        description={
          deleteTarget?.imageCount
            ? t('manage.classification.deleteConfirmWithImages', { count: deleteTarget.imageCount })
            : t('manage.classification.deleteConfirmEmpty')
        }
        onConfirm={() => {
          if (deleteTarget) {
            deleteClassification.mutate(deleteTarget.id, {
              onSuccess: () => setDeleteTarget(null),
            })
          }
        }}
        isLoading={deleteClassification.isPending}
      />
    </div>
  )
}
