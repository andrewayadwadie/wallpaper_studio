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
import { Textarea } from '@/shared/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import type { AppSummary } from '../api/appsManagementApi'
import { useCreateApp } from '../hooks/useCreateApp'
import { useUpdateApp } from '../hooks/useUpdateApp'

const schema = z.object({
  name: z.string().min(1, 'Required').max(100),
  description: z.string().max(500).optional(),
  platform: z.enum(['android', 'ios', 'both']),
})

type FormValues = z.infer<typeof schema>

interface AppFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editApp?: AppSummary | null
}

export function AppFormModal({ open, onOpenChange, editApp }: AppFormModalProps) {
  const { t } = useTranslation()
  const [apiError, setApiError] = useState<string | null>(null)
  const createApp = useCreateApp()
  const updateApp = useUpdateApp()
  const isEdit = !!editApp

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '', platform: 'both' },
  })

  useEffect(() => {
    if (open) {
      setApiError(null)
      if (editApp) {
        reset({ name: editApp.name, description: editApp.description ?? '', platform: editApp.platform })
      } else {
        reset({ name: '', description: '', platform: 'both' })
      }
    }
  }, [open, editApp, reset])

  const onSubmit = (values: FormValues) => {
    setApiError(null)
    if (isEdit && editApp) {
      updateApp.mutate(
        { id: editApp.id, body: values },
        {
          onSuccess: () => onOpenChange(false),
          onError: (err: unknown) => {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
            setApiError(msg ?? 'Failed to update app')
          },
        },
      )
    } else {
      createApp.mutate(values, {
        onSuccess: () => onOpenChange(false),
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
          if (msg?.includes('DUPLICATE_APP_NAME') || msg?.includes('already exists')) {
            setApiError(t('manage.app.errors.duplicateName'))
          } else {
            setApiError(msg ?? 'Failed to create app')
          }
        },
      })
    }
  }

  const isPending = createApp.isPending || updateApp.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-brand-card border-white/10 text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? t('manage.app.editApp') : t('manage.app.addNew')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="app-name">{t('manage.app.form.name')}</Label>
            <Input
              id="app-name"
              {...register('name')}
              placeholder={t('manage.app.form.namePlaceholder')}
              className="bg-brand-sidebar border-white/10"
            />
            {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="app-desc">{t('manage.app.form.description')}</Label>
            <Textarea
              id="app-desc"
              {...register('description')}
              placeholder={t('manage.app.form.descriptionPlaceholder')}
              className="bg-brand-sidebar border-white/10 resize-none"
              rows={3}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t('manage.app.form.platform')}</Label>
            <Select value={watch('platform')} onValueChange={(v) => setValue('platform', v as 'android' | 'ios' | 'both')}>
              <SelectTrigger className="bg-brand-sidebar border-white/10">
                <SelectValue placeholder={t('manage.app.form.platformPlaceholder')} />
              </SelectTrigger>
              <SelectContent className="bg-brand-card border-white/10">
                <SelectItem value="android">{t('manage.app.platform.android')}</SelectItem>
                <SelectItem value="ios">{t('manage.app.platform.ios')}</SelectItem>
                <SelectItem value="both">{t('manage.app.platform.both')}</SelectItem>
              </SelectContent>
            </Select>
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
