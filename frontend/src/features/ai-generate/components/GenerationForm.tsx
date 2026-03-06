import { useTranslation } from 'react-i18next'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { StyleSelector } from './StyleSelector'
import { SizeSelector } from './SizeSelector'
import { ProviderToggle } from './ProviderToggle'
import { Skeleton } from '@/shared/components/Skeleton'
import type { StyleItem, SizeItem, ProviderItem, QuotaData } from '../api/aiApi'

const formSchema = z.object({
  prompt: z.string().min(1, 'validation.promptRequired').max(500),
  style: z.string().min(1, 'validation.styleRequired'),
  size: z.string().min(1, 'validation.sizeRequired'),
  provider: z.string().min(1, 'validation.providerRequired'),
  category: z.string().optional(),
})

export type GenerationFormValues = z.infer<typeof formSchema>

interface GenerationFormProps {
  styles: StyleItem[]
  sizes: SizeItem[]
  providers: ProviderItem[]
  categories: { id: string; name: string }[]
  quota: QuotaData | undefined
  isLoadingOptions: boolean
  isGenerating: boolean
  onSubmit: (values: GenerationFormValues) => void
  defaultValues?: Partial<GenerationFormValues>
}

export function GenerationForm({
  styles,
  sizes,
  providers,
  categories,
  quota,
  isLoadingOptions,
  isGenerating,
  onSubmit,
  defaultValues,
}: GenerationFormProps) {
  const { t } = useTranslation()

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<GenerationFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      provider: providers.find((p) => p.available)?.id ?? 'gemini',
      ...defaultValues,
    },
  })

  const promptValue = watch('prompt') ?? ''
  const quotaExceeded = quota ? quota.remaining === 0 : false

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Quota warning */}
      {quota && quota.warning && !quotaExceeded && (
        <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3">
          <p className="text-sm text-yellow-400">
            {t('aiGenerate.quota.warning', { remaining: quota.remaining })}
          </p>
        </div>
      )}
      {quotaExceeded && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3">
          <p className="text-sm text-red-400">{t('aiGenerate.quota.exceeded')}</p>
        </div>
      )}

      {/* Prompt */}
      <div>
        <label className="block text-sm font-medium text-white mb-1.5">
          {t('aiGenerate.form.promptLabel')}
        </label>
        <textarea
          {...register('prompt')}
          rows={4}
          placeholder={t('aiGenerate.form.promptPlaceholder')}
          className="w-full px-4 py-3 rounded-lg bg-brand-sidebar border border-brand-border text-white placeholder:text-brand-muted text-sm resize-none focus:outline-none focus:border-brand-cyan/50 transition-colors"
        />
        <div className="flex justify-between mt-1">
          {errors.prompt ? (
            <p className="text-xs text-red-400">{t(`aiGenerate.${errors.prompt.message}`)}</p>
          ) : (
            <span />
          )}
          <p className="text-xs text-brand-muted">
            {t('aiGenerate.form.promptHint', { count: promptValue.length })}
          </p>
        </div>
      </div>

      {/* Style */}
      <div>
        <label className="block text-sm font-medium text-white mb-1.5">
          {t('aiGenerate.form.styleLabel')}
        </label>
        <Controller
          name="style"
          control={control}
          render={({ field }) => (
            <StyleSelector
              value={field.value}
              onChange={field.onChange}
              styles={styles}
              isLoading={isLoadingOptions}
            />
          )}
        />
        {errors.style && (
          <p className="text-xs text-red-400 mt-1">{t(`aiGenerate.${errors.style.message}`)}</p>
        )}
      </div>

      {/* Size */}
      <div>
        <label className="block text-sm font-medium text-white mb-1.5">
          {t('aiGenerate.form.sizeLabel')}
        </label>
        <Controller
          name="size"
          control={control}
          render={({ field }) => (
            <SizeSelector
              value={field.value}
              onChange={field.onChange}
              sizes={sizes}
              isLoading={isLoadingOptions}
            />
          )}
        />
        {errors.size && (
          <p className="text-xs text-red-400 mt-1">{t(`aiGenerate.${errors.size.message}`)}</p>
        )}
      </div>

      {/* Provider */}
      <div>
        <label className="block text-sm font-medium text-white mb-1.5">
          {t('aiGenerate.form.providerLabel')}
        </label>
        {isLoadingOptions ? (
          <Skeleton className="h-10 w-full rounded-lg" />
        ) : (
          <Controller
            name="provider"
            control={control}
            render={({ field }) => (
              <ProviderToggle
                value={field.value}
                onChange={field.onChange}
                providers={providers}
              />
            )}
          />
        )}
      </div>

      {/* Category */}
      <div>
        <label className="block text-sm font-medium text-white mb-1.5">
          {t('aiGenerate.form.categoryLabel')}
        </label>
        <select
          {...register('category')}
          className="w-full px-4 py-2.5 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50 transition-colors"
        >
          <option value="">{t('aiGenerate.form.noCategoryOption')}</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isGenerating || quotaExceeded}
        className="w-full py-3 px-6 rounded-lg bg-brand-cyan text-brand-bg font-semibold text-sm flex items-center justify-center gap-2 hover:bg-brand-cyan/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isGenerating && <Loader2 className="w-4 h-4 animate-spin" />}
        {isGenerating ? t('aiGenerate.buttons.generating') : t('aiGenerate.buttons.generate')}
      </button>
    </form>
  )
}
