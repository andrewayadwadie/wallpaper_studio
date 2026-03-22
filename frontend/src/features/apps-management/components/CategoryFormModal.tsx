import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/shared/components/ui/dialog'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import type { CategorySummary, CategoryType, CategoryTypeInput } from '../api/appsManagementApi'
import { useCreateCategory } from '../hooks/useCreateCategory'
import { useUpdateCategory } from '../hooks/useUpdateCategory'

const schema = z.object({
  name: z.string().min(1, 'Required').max(100),
  displayOrder: z.number().int().min(0),
  type: z.enum(['images', 'videos', 'image_classification']),
})

type FormValues = z.infer<typeof schema>

interface CategoryFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  appId: string
  editCategory?: CategorySummary | null
}

export function CategoryFormModal({ open, onOpenChange, appId, editCategory }: CategoryFormModalProps) {
  const { t } = useTranslation()
  const [apiError, setApiError] = useState<string | null>(null)
  const createCategory = useCreateCategory(appId)
  const updateCategory = useUpdateCategory(appId)
  const isEdit = !!editCategory

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', displayOrder: 0, type: 'images' },
  })

  useEffect(() => {
    if (open) {
      setApiError(null)
      if (editCategory) {
        reset({ name: editCategory.name, displayOrder: editCategory.displayOrder, type: (editCategory.type?.toLowerCase() ?? 'images') as CategoryTypeInput })
      } else {
        reset({ name: '', displayOrder: 0, type: 'images' })
      }
    }
  }, [open, editCategory, reset])

  const onSubmit = (values: FormValues) => {
    setApiError(null)
    const handleError = (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      if (msg?.includes('DUPLICATE_CATEGORY_NAME') || msg?.includes('already exists')) {
        setApiError(t('manage.category.errors.duplicateName'))
      } else {
        setApiError(msg ?? 'Failed to save category')
      }
    }

    if (isEdit && editCategory) {
      // Do not send type on update — it is immutable
      updateCategory.mutate(
        { categoryId: editCategory.id, body: { name: values.name, displayOrder: values.displayOrder } },
        { onSuccess: () => onOpenChange(false), onError: handleError },
      )
    } else {
      createCategory.mutate(values, { onSuccess: () => onOpenChange(false), onError: handleError })
    }
  }

  const isPending = createCategory.isPending || updateCategory.isPending

  const categoryTypeLabel = (type: CategoryType): string => {
    switch (type) {
      case 'IMAGES': return t('manage.category.type.images')
      case 'VIDEOS': return t('manage.category.type.videos')
      case 'IMAGE_CLASSIFICATION': return t('manage.category.type.imageClassification')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-brand-card border-white/10 text-white sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{isEdit ? t('manage.category.editCategory') : t('manage.category.addNew')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">{t('manage.category.form.name')}</Label>
            <Input
              id="cat-name"
              {...register('name')}
              placeholder={t('manage.category.form.namePlaceholder')}
              className="bg-brand-sidebar border-white/10"
            />
            {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-order">{t('manage.category.form.displayOrder')}</Label>
            <Input
              id="cat-order"
              type="number"
              min={0}
              {...register('displayOrder', { valueAsNumber: true })}
              className="bg-brand-sidebar border-white/10"
            />
            {errors.displayOrder && <p className="text-xs text-red-400">{errors.displayOrder.message}</p>}
          </div>

          {/* Category Type — editable only on create */}
          <div className="space-y-1.5">
            <Label>{t('manage.category.form.type')}</Label>
            {isEdit ? (
              <Input
                value={categoryTypeLabel(editCategory?.type ?? 'IMAGES')}
                disabled
                className="bg-brand-sidebar border-white/10 opacity-60"
              />
            ) : (
              <Select value={watch('type')} onValueChange={(v) => setValue('type', v as CategoryTypeInput)}>
                <SelectTrigger className="bg-brand-sidebar border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-brand-card border-white/10">
                  <SelectItem value="images">{t('manage.category.type.images')}</SelectItem>
                  <SelectItem value="videos">{t('manage.category.type.videos')}</SelectItem>
                  <SelectItem value="image_classification">{t('manage.category.type.imageClassification')}</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          {apiError && <p className="text-xs text-red-400">{apiError}</p>}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="text-brand-muted">
              {t('manage.confirm.cancel')}
            </Button>
            <Button type="submit" disabled={isPending} className="bg-brand-cyan text-brand-bg hover:bg-brand-cyan/90">
              {isPending ? '...' : isEdit ? t('manage.confirm.save') : t('manage.confirm.create')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
