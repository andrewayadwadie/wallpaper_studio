import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, FolderOpen } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import type { CategorySummary } from '../api/appsManagementApi'
import { CategoryCard } from './CategoryCard'
import { CategoryFormModal } from './CategoryFormModal'

interface CategoryListProps {
  categories: CategorySummary[] | undefined
  isLoading: boolean
  appId: string
  appName: string
}

export function CategoryList({ categories, isLoading, appId, appName }: CategoryListProps) {
  const { t } = useTranslation()
  const [createOpen, setCreateOpen] = useState(false)
  const [editCategory, setEditCategory] = useState<CategorySummary | null>(null)

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
        <h2 className="text-sm font-semibold text-white truncate max-w-[60%]">{appName}</h2>
        <Button
          size="sm"
          onClick={() => setCreateOpen(true)}
          className="bg-brand-purple text-white hover:bg-brand-purple/90 gap-1"
        >
          <Plus className="h-3.5 w-3.5" />
          {t('manage.category.addNew')}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pe-1">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg bg-brand-sidebar" />
          ))
        ) : !categories?.length ? (
          <div className="flex flex-col items-center justify-center h-40 text-brand-muted gap-2">
            <FolderOpen className="h-8 w-8 opacity-30" />
            <p className="text-sm">{t('manage.category.addNew')}</p>
          </div>
        ) : (
          categories.map((cat) => (
            <CategoryCard
              key={cat.id}
              category={cat}
              appId={appId}
              appName={appName}
              onEdit={() => setEditCategory(cat)}
            />
          ))
        )}
      </div>

      <CategoryFormModal open={createOpen} onOpenChange={setCreateOpen} appId={appId} />
      <CategoryFormModal
        open={!!editCategory}
        onOpenChange={(o) => !o && setEditCategory(null)}
        appId={appId}
        editCategory={editCategory}
      />
    </div>
  )
}
