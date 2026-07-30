import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, ChevronRight, Pencil, Trash2, Layers, LayoutGrid } from 'lucide-react'
import { CategoryMediaDialog } from '@/features/media/components/CategoryMediaDialog'
import { Button } from '@/shared/components/ui/button'
import { Badge } from '@/shared/components/ui/badge'
import type { CategorySummary, CategoryType } from '../api/appsManagementApi'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import { useDeleteCategory } from '../hooks/useDeleteCategory'
import { ImageGrid } from './ImageGrid'
import { ClassificationImageGrid } from './ClassificationImageGrid'
import { ClassificationList } from './ClassificationList'

interface CategoryCardProps {
  category: CategorySummary
  appId: string
  appName?: string
  onEdit: () => void
}

function categoryTypeBadgeStyle(type: CategoryType): string {
  switch (type) {
    case 'IMAGES':
      return 'bg-brand-cyan/15 text-brand-cyan border-brand-cyan/30'
    case 'VIDEOS':
      return 'bg-brand-purple/15 text-brand-purple border-brand-purple/30'
    case 'IMAGE_CLASSIFICATION':
      return 'bg-brand-muted/15 text-brand-muted border-brand-muted/30'
  }
}

function categoryTypeLabel(type: CategoryType, t: (key: string) => string): string {
  switch (type) {
    case 'IMAGES':
      return t('manage.category.type.images')
    case 'VIDEOS':
      return t('manage.category.type.videos')
    case 'IMAGE_CLASSIFICATION':
      return t('manage.category.type.imageClassification')
  }
}

export function CategoryCard({ category, appId, appName, onEdit }: CategoryCardProps) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [classificationsOpen, setClassificationsOpen] = useState(false)
  const [mediaManagerOpen, setMediaManagerOpen] = useState(false)
  const deleteCategory = useDeleteCategory(appId)

  const imageCount = category._count.imageAssignments + (category._count.uploadedImages ?? 0)
  const isClassification = category.type === 'IMAGE_CLASSIFICATION'

  return (
    <>
      <div className="rounded-lg border border-white/10 bg-brand-sidebar overflow-hidden">
        <div className="flex items-center gap-2 p-3">
          <Button
            size="icon"
            variant="ghost"
            className="h-6 w-6 shrink-0 text-brand-muted"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </Button>

          {/* Opens the media manager (spec FR-001); the chevron still expands inline. */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setMediaManagerOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setMediaManagerOpen(true)
              }
            }}
            className="flex-1 min-w-0 cursor-pointer rounded transition-colors hover:bg-white/5"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-white text-sm truncate">{category.name}</span>
              <Badge className="text-[10px] bg-brand-sidebar border-white/10 text-brand-muted shrink-0">
                #{category.displayOrder}
              </Badge>
              <Badge className={`text-[10px] shrink-0 ${categoryTypeBadgeStyle(category.type ?? 'IMAGES')}`}>
                {categoryTypeLabel(category.type ?? 'IMAGES', t)}
              </Badge>
            </div>
            <p className="text-xs text-brand-muted mt-0.5">
              {t(
                category.type === 'VIDEOS' ? 'manage.category.videos' : 'manage.category.images',
                { count: imageCount },
              )}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-brand-muted hover:text-brand-cyan"
              onClick={() => setMediaManagerOpen(true)}
              title={t('manage.category.openMediaManager')}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </Button>
            {isClassification && (
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-brand-muted hover:text-brand-cyan"
                onClick={() => setClassificationsOpen((v) => !v)}
                title={t('manage.classification.manage')}
              >
                <Layers className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-brand-muted hover:text-white"
              onClick={onEdit}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-brand-muted hover:text-red-400"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {classificationsOpen && isClassification && (
          <div className="border-t border-white/10 px-3 pb-3">
            <ClassificationList appId={appId} categoryId={category.id} />
          </div>
        )}

        {expanded && (
          <div className="border-t border-white/10 px-3 pb-3">
            {isClassification ? (
              <ClassificationImageGrid appId={appId} categoryId={category.id} isExpanded={expanded} />
            ) : (
              <ImageGrid appId={appId} categoryId={category.id} isExpanded={expanded} />
            )}
          </div>
        )}
      </div>

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('manage.category.deleteCategory')}
        description={
          imageCount > 0
            ? t('manage.category.deleteConfirmWithImages', { count: imageCount })
            : t('manage.category.deleteConfirmEmpty')
        }
        onConfirm={() => deleteCategory.mutate(category.id, { onSuccess: () => setDeleteOpen(false) })}
        isLoading={deleteCategory.isPending}
      />

      <CategoryMediaDialog
        open={mediaManagerOpen}
        appId={appId}
        appName={appName ?? ''}
        categoryId={category.id}
        categoryName={category.name}
        onOpenChange={setMediaManagerOpen}
      />
    </>
  )
}

