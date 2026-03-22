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
  about: z.string().max(2000).optional(),
  privacyPolicy: z.string().max(5000).optional(),
  termsOfUse: z.string().max(5000).optional(),
  androidShareLink: z.string().url().optional().or(z.literal('')),
  iphoneShareLink: z.string().url().optional().or(z.literal('')),
  contactEmail: z.string().email().optional().or(z.literal('')),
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
    defaultValues: {
      name: '',
      description: '',
      platform: 'both',
      about: '',
      privacyPolicy: '',
      termsOfUse: '',
      androidShareLink: '',
      iphoneShareLink: '',
      contactEmail: '',
    },
  })

  useEffect(() => {
    if (open) {
      setApiError(null)
      if (editApp) {
        reset({
          name: editApp.name,
          description: editApp.description ?? '',
          platform: editApp.platform,
          about: editApp.about ?? '',
          privacyPolicy: editApp.privacyPolicy ?? '',
          termsOfUse: editApp.termsOfUse ?? '',
          androidShareLink: editApp.androidShareLink ?? '',
          iphoneShareLink: editApp.iphoneShareLink ?? '',
          contactEmail: editApp.contactEmail ?? '',
        })
      } else {
        reset({
          name: '',
          description: '',
          platform: 'both',
          about: '',
          privacyPolicy: '',
          termsOfUse: '',
          androidShareLink: '',
          iphoneShareLink: '',
          contactEmail: '',
        })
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
      <DialogContent className="bg-brand-card border-white/10 text-white sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? t('manage.app.editApp') : t('manage.app.addNew')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* ── Basic Info ── */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
              {t('manage.app.form.sectionBasicInfo')}
            </legend>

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

            <div className="space-y-1.5">
              <Label htmlFor="app-about">{t('manage.app.form.about')}</Label>
              <Textarea
                id="app-about"
                {...register('about')}
                placeholder={t('manage.app.form.aboutPlaceholder')}
                className="bg-brand-sidebar border-white/10 resize-none"
                rows={3}
              />
            </div>
          </fieldset>

          {/* ── Legal ── */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
              {t('manage.app.form.sectionLegal')}
            </legend>

            <div className="space-y-1.5">
              <Label htmlFor="app-privacy">{t('manage.app.form.privacyPolicy')}</Label>
              <Textarea
                id="app-privacy"
                {...register('privacyPolicy')}
                placeholder={t('manage.app.form.privacyPolicyPlaceholder')}
                className="bg-brand-sidebar border-white/10 resize-none"
                rows={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="app-terms">{t('manage.app.form.termsOfUse')}</Label>
              <Textarea
                id="app-terms"
                {...register('termsOfUse')}
                placeholder={t('manage.app.form.termsOfUsePlaceholder')}
                className="bg-brand-sidebar border-white/10 resize-none"
                rows={3}
              />
            </div>
          </fieldset>

          {/* ── Sharing ── */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
              {t('manage.app.form.sectionSharing')}
            </legend>

            <div className="space-y-1.5">
              <Label htmlFor="app-android-link">{t('manage.app.form.androidShareLink')}</Label>
              <Input
                id="app-android-link"
                type="url"
                {...register('androidShareLink')}
                placeholder={t('manage.app.form.androidShareLinkPlaceholder')}
                className="bg-brand-sidebar border-white/10"
              />
              {errors.androidShareLink && <p className="text-xs text-red-400">{errors.androidShareLink.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="app-iphone-link">{t('manage.app.form.iphoneShareLink')}</Label>
              <Input
                id="app-iphone-link"
                type="url"
                {...register('iphoneShareLink')}
                placeholder={t('manage.app.form.iphoneShareLinkPlaceholder')}
                className="bg-brand-sidebar border-white/10"
              />
              {errors.iphoneShareLink && <p className="text-xs text-red-400">{errors.iphoneShareLink.message}</p>}
            </div>
          </fieldset>

          {/* ── Contact ── */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
              {t('manage.app.form.sectionContact')}
            </legend>

            <div className="space-y-1.5">
              <Label htmlFor="app-contact-email">{t('manage.app.form.contactEmail')}</Label>
              <Input
                id="app-contact-email"
                type="email"
                {...register('contactEmail')}
                placeholder={t('manage.app.form.contactEmailPlaceholder')}
                className="bg-brand-sidebar border-white/10"
              />
              {errors.contactEmail && <p className="text-xs text-red-400">{errors.contactEmail.message}</p>}
            </div>
          </fieldset>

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
