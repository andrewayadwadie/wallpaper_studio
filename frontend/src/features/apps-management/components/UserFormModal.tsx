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
import type { AppUser } from '../api/appUsersApi'
import { useCreateAppUser } from '../hooks/useCreateAppUser'
import { useUpdateAppUser } from '../hooks/useUpdateAppUser'

const createSchema = z.object({
  name: z.string().min(1, 'Required').max(100),
  email: z.string().email().optional().or(z.literal('')),
  deviceId: z.string().min(1, 'Required').max(255),
  userType: z.enum(['GUEST', 'PREMIUM']),
})

const editSchema = z.object({
  name: z.string().min(1, 'Required').max(100),
  email: z.string().email().optional().or(z.literal('')),
  userType: z.enum(['GUEST', 'PREMIUM']),
})

type CreateFormValues = z.infer<typeof createSchema>
type EditFormValues = z.infer<typeof editSchema>

interface UserFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  appId: string
  editUser?: AppUser | null
}

export function UserFormModal({ open, onOpenChange, appId, editUser }: UserFormModalProps) {
  const { t } = useTranslation()
  const [apiError, setApiError] = useState<string | null>(null)
  const createUser = useCreateAppUser(appId)
  const updateUser = useUpdateAppUser(appId)
  const isEdit = !!editUser

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<CreateFormValues>({
    resolver: zodResolver(isEdit ? editSchema : createSchema),
    defaultValues: {
      name: '',
      email: '',
      deviceId: '',
      userType: 'GUEST',
    },
  })

  useEffect(() => {
    if (open) {
      setApiError(null)
      if (editUser) {
        reset({
          name: editUser.name ?? '',
          email: editUser.email ?? '',
          deviceId: editUser.deviceId,
          userType: editUser.userType,
        })
      } else {
        reset({ name: '', email: '', deviceId: '', userType: 'GUEST' })
      }
    }
  }, [open, editUser, reset])

  const onSubmit = (values: CreateFormValues | EditFormValues) => {
    setApiError(null)
    const cleanEmail = 'email' in values && values.email ? values.email : undefined

    if (isEdit && editUser) {
      updateUser.mutate(
        {
          userId: editUser.id,
          data: {
            name: values.name,
            ...(cleanEmail !== undefined ? { email: cleanEmail } : {}),
            userType: values.userType,
          },
        },
        {
          onSuccess: () => onOpenChange(false),
          onError: (err: unknown) => {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
            setApiError(msg ?? 'Failed to update user')
          },
        },
      )
    } else {
      const createValues = values as CreateFormValues
      createUser.mutate(
        {
          name: createValues.name,
          ...(cleanEmail !== undefined ? { email: cleanEmail } : {}),
          deviceId: createValues.deviceId,
          userType: createValues.userType,
        },
        {
          onSuccess: () => onOpenChange(false),
          onError: (err: unknown) => {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
            setApiError(msg ?? 'Failed to create user')
          },
        },
      )
    }
  }

  const isPending = createUser.isPending || updateUser.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-brand-card border-white/10 text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? t('manage.users.editUser') : t('manage.users.addUser')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="user-name">{t('manage.users.name')}</Label>
            <Input
              id="user-name"
              {...register('name')}
              placeholder={t('manage.users.name')}
              className="bg-brand-sidebar border-white/10"
            />
            {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="user-email">{t('manage.users.email')}</Label>
            <Input
              id="user-email"
              type="email"
              {...register('email')}
              placeholder={t('manage.users.email')}
              className="bg-brand-sidebar border-white/10"
            />
            {errors.email && <p className="text-xs text-red-400">{errors.email.message}</p>}
          </div>

          {!isEdit && (
            <div className="space-y-1.5">
              <Label htmlFor="user-device-id">{t('manage.users.deviceId')}</Label>
              <Input
                id="user-device-id"
                {...register('deviceId')}
                placeholder={t('manage.users.deviceId')}
                className="bg-brand-sidebar border-white/10"
              />
              {errors.deviceId && <p className="text-xs text-red-400">{errors.deviceId.message}</p>}
            </div>
          )}

          <div className="space-y-1.5">
            <Label>{t('manage.users.type')}</Label>
            <Select value={watch('userType')} onValueChange={(v) => setValue('userType', v as 'GUEST' | 'PREMIUM')}>
              <SelectTrigger className="bg-brand-sidebar border-white/10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-brand-card border-white/10">
                <SelectItem value="GUEST">{t('manage.users.guest')}</SelectItem>
                <SelectItem value="PREMIUM">{t('manage.users.premium')}</SelectItem>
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
