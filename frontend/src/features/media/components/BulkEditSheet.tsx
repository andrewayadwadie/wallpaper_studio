import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import { useCategories } from '@/features/apps-management/hooks/useCategories'
import { useClassifications } from '@/features/apps-management/hooks/useClassifications'
import type { BulkChanges } from '../api/media.api'
import { BulkEditFormSchema, type BulkEditForm } from '../api/media.schemas'

interface BulkEditSheetProps {
  open: boolean
  appId: string
  currentCategoryId: string
  selectedCount: number
  isLoading: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (changes: BulkChanges) => void
}

const UNCHANGED = ''
const CLEAR_CLASSIFICATION = '__clear__'

/**
 * Bulk edit exposes exactly the three properties that already exist on media
 * items (spec FR-019a, decision R-001). Every field starts unchanged, and only
 * the fields the administrator actually sets are sent.
 */
export function BulkEditSheet({
  open,
  appId,
  currentCategoryId,
  selectedCount,
  isLoading,
  onOpenChange,
  onSubmit,
}: BulkEditSheetProps) {
  const { t } = useTranslation('media')
  const categoriesQuery = useCategories(appId)

  const { register, handleSubmit, watch, reset } = useForm<BulkEditForm>({
    resolver: zodResolver(BulkEditFormSchema),
    defaultValues: { categoryId: UNCHANGED, classificationId: UNCHANGED, isTopRated: 'unchanged' },
  })

  const values = watch()
  const destinationCategoryId = values.categoryId || currentCategoryId
  const classificationsQuery = useClassifications(appId, destinationCategoryId)

  // Submission is blocked until at least one field actually changes (FR-020).
  const hasChanges =
    Boolean(values.categoryId) ||
    Boolean(values.classificationId) ||
    values.isTopRated !== 'unchanged'

  const submit = handleSubmit((values) => {
    const changes: BulkChanges = {}
    if (values.categoryId) changes.categoryId = values.categoryId
    if (values.classificationId === CLEAR_CLASSIFICATION) changes.classificationId = null
    else if (values.classificationId) changes.classificationId = values.classificationId
    if (values.isTopRated !== 'unchanged') changes.isTopRated = values.isTopRated === 'true'

    onSubmit(changes)
  })

  const close = (next: boolean) => {
    if (!next) reset()
    onOpenChange(next)
  }

  const selectClasses =
    'w-full rounded-md border border-white/10 bg-brand-sidebar px-3 py-2 text-sm text-white'

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-md border-white/10 bg-brand-card">
        <DialogHeader>
          <DialogTitle className="text-start text-white">
            {t('bulk.edit.title', { count: selectedCount })}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="bulk-category" className="text-xs text-brand-muted">
              {t('bulk.edit.moveToCategory')}
            </Label>
            <select id="bulk-category" className={selectClasses} {...register('categoryId')}>
              <option value={UNCHANGED}>{t('bulk.edit.unchanged')}</option>
              {(categoriesQuery.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bulk-classification" className="text-xs text-brand-muted">
              {t('bulk.edit.moveToSubCategory')}
            </Label>
            <select
              id="bulk-classification"
              className={selectClasses}
              {...register('classificationId')}
            >
              <option value={UNCHANGED}>{t('bulk.edit.unchanged')}</option>
              <option value={CLEAR_CLASSIFICATION}>{t('bulk.edit.clearSubCategory')}</option>
              {(classificationsQuery.data ?? []).map((classification) => (
                <option key={classification.id} value={classification.id}>
                  {classification.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-brand-muted">{t('bulk.edit.subCategoryHint')}</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bulk-featured" className="text-xs text-brand-muted">
              {t('bulk.edit.featured')}
            </Label>
            <select id="bulk-featured" className={selectClasses} {...register('isTopRated')}>
              <option value="unchanged">{t('bulk.edit.unchanged')}</option>
              <option value="true">{t('bulk.edit.featuredOn')}</option>
              <option value="false">{t('bulk.edit.featuredOff')}</option>
            </select>
          </div>

          {!hasChanges && <p className="text-xs text-brand-muted">{t('bulk.edit.noChanges')}</p>}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => close(false)} disabled={isLoading}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={isLoading || !hasChanges}>
              {isLoading ? t('common.working') : t('bulk.edit.apply')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
