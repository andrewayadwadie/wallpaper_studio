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
import type { CategorySummary } from '../api/appsManagementApi'
import { useCreateCategory } from '../hooks/useCreateCategory'
import { useUpdateCategory } from '../hooks/useUpdateCategory'

const schema = z.object({
  name: z.string().min(1, 'Required').max(100),
  displayOrder: z.number().int().min(0),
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

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', displayOrder: 0 },
  })

  useEffect(() => {
    if (open) {
      setApiError(null)
      if (editCategory) {
        reset({ name: editCategory.name, displayOrder: editCategory.displayOrder })
      } else {
        reset({ name: '', displayOrder: 0 })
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
      updateCategory.mutate(
        { categoryId: editCategory.id, body: values },
        { onSuccess: () => onOpenChange(false), onError: handleError },
      )
    } else {
      createCategory.mutate(values, { onSuccess: () => onOpenChange(false), onError: handleError })
    }
  }

  const isPending = createCategory.isPending || updateCategory.isPending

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
