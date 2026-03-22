import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ImageIcon } from 'lucide-react'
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
import type { Classification } from '../api/classificationsApi'
import { useCreateClassification, useUpdateClassification } from '../hooks/useClassifications'

const schema = z.object({
  name: z.string().min(1, 'Required').max(100),
})

type FormValues = z.infer<typeof schema>

interface ClassificationFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  appId: string
  categoryId: string
  editClassification?: Classification | null
}

export function ClassificationFormModal({
  open,
  onOpenChange,
  appId,
  categoryId,
  editClassification,
}: ClassificationFormModalProps) {
  const { t } = useTranslation()
  const [apiError, setApiError] = useState<string | null>(null)
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const createClassification = useCreateClassification(appId, categoryId)
  const updateClassification = useUpdateClassification(appId, categoryId)
  const isEdit = !!editClassification

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '' },
  })

  useEffect(() => {
    if (open) {
      setApiError(null)
      setThumbnailFile(null)
      if (editClassification) {
        reset({ name: editClassification.name })
        setThumbnailPreview(editClassification.thumbnailUrl || null)
      } else {
        reset({ name: '' })
        setThumbnailPreview(null)
      }
    }
  }, [open, editClassification, reset])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      setThumbnailFile(file)
      const url = URL.createObjectURL(file)
      setThumbnailPreview(url)
    }
  }

  const onSubmit = (values: FormValues) => {
    setApiError(null)

    // On create, thumbnail is required
    if (!isEdit && !thumbnailFile) {
      setApiError(t('manage.classification.form.thumbnailRequired'))
      return
    }

    const formData = new FormData()
    formData.append('name', values.name)
    if (thumbnailFile) {
      formData.append('thumbnail', thumbnailFile)
    }

    const handleError = (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setApiError(msg ?? 'Failed to save classification')
    }

    if (isEdit && editClassification) {
      updateClassification.mutate(
        { classificationId: editClassification.id, formData },
        { onSuccess: () => onOpenChange(false), onError: handleError },
      )
    } else {
      createClassification.mutate(formData, {
        onSuccess: () => onOpenChange(false),
        onError: handleError,
      })
    }
  }

  const isPending = createClassification.isPending || updateClassification.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-brand-card border-white/10 text-white sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t('manage.classification.edit') : t('manage.classification.add')}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cls-name">{t('manage.classification.form.name')}</Label>
            <Input
              id="cls-name"
              {...register('name')}
              placeholder={t('manage.classification.form.namePlaceholder')}
              className="bg-brand-sidebar border-white/10"
            />
            {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>{t('manage.classification.form.thumbnail')}</Label>
            <div
              className="flex items-center gap-3 p-3 rounded-lg bg-brand-sidebar border border-white/10 cursor-pointer hover:border-brand-cyan/50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              {thumbnailPreview ? (
                <img
                  src={thumbnailPreview}
                  alt="Thumbnail preview"
                  className="h-12 w-12 rounded object-cover"
                />
              ) : (
                <div className="h-12 w-12 rounded bg-brand-card flex items-center justify-center">
                  <ImageIcon className="h-5 w-5 text-brand-muted" />
                </div>
              )}
              <span className="text-sm text-brand-muted">
                {thumbnailFile ? thumbnailFile.name : t('manage.classification.form.thumbnailHint')}
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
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
