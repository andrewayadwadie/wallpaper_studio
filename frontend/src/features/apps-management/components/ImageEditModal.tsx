import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/shared/components/ui/dialog'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import type { ImageSummary } from '../api/appsManagementApi'
import { useCategories } from '../hooks/useCategories'
import { useUpdateImage } from '../hooks/useUpdateImage'

interface ImageEditModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  image: ImageSummary | null
  appId: string
  categoryId: string
}

export function ImageEditModal({ open, onOpenChange, image, appId, categoryId }: ImageEditModalProps) {
  const { t } = useTranslation()
  const { data: categories } = useCategories(appId)
  const updateImage = useUpdateImage(categoryId)
  const [isTopRated, setIsTopRated] = useState(false)
  const [targetCategoryId, setTargetCategoryId] = useState<string>('')
  const [apiError, setApiError] = useState<string | null>(null)

  useEffect(() => {
    if (open && image) {
      setIsTopRated(image.isTopRated)
      setTargetCategoryId(categoryId)
      setApiError(null)
    }
  }, [open, image, categoryId])

  const onSave = () => {
    if (!image) return
    setApiError(null)
    const body: { isTopRated?: boolean; categoryId?: string } = {}
    if (isTopRated !== image.isTopRated) body.isTopRated = isTopRated
    if (targetCategoryId !== categoryId) body.categoryId = targetCategoryId

    updateImage.mutate(
      { imageId: image.id, body },
      {
        onSuccess: () => onOpenChange(false),
        onError: (err: unknown) => {
          const code = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
          if (code?.includes('CROSS_APP_MOVE')) {
            setApiError(t('manage.image.errors.crossAppMove'))
          } else if (code?.includes('DUPLICATE_ASSIGNMENT')) {
            setApiError(t('manage.image.errors.duplicateAssignment'))
          } else {
            setApiError(code ?? 'Failed to update image')
          }
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-brand-card border-white/10 text-white sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('manage.image.editImage')}</DialogTitle>
        </DialogHeader>

        {image && (
          <div className="space-y-4">
            <img
              src={image.thumbUrl}
              alt={image.photographerName}
              className="w-full h-32 object-cover rounded-md"
            />

            <div className="flex items-center gap-2">
              <Checkbox
                id="top-rated"
                checked={isTopRated}
                onCheckedChange={(v) => setIsTopRated(!!v)}
              />
              <Label htmlFor="top-rated">{t('manage.image.form.topRated')}</Label>
            </div>

            <div className="space-y-1.5">
              <Label>{t('manage.image.form.targetCategory')}</Label>
              <Select value={targetCategoryId} onValueChange={setTargetCategoryId}>
                <SelectTrigger className="bg-brand-sidebar border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-brand-card border-white/10">
                  {categories?.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {apiError && <p className="text-xs text-red-400">{apiError}</p>}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="text-brand-muted">
            {t('manage.confirm.cancel')}
          </Button>
          <Button onClick={onSave} disabled={updateImage.isPending} className="bg-brand-cyan text-brand-bg hover:bg-brand-cyan/90">
            {updateImage.isPending ? '...' : t('manage.confirm.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
