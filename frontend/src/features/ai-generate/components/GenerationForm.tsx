import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { PromptInput } from './PromptInput'
import { StyleSelector } from './StyleSelector'
import { AspectRatioPicker } from './AspectRatioPicker'
import { BatchSelector } from './BatchSelector'
import { QualitySelector } from './QualitySelector'
import { AudienceSelector } from './AudienceSelector'
import { AdvancedOptions } from './AdvancedOptions'
import { TextOverlayControl } from './TextOverlayControl'
import { SeedControl } from './SeedControl'
import { ColorPaletteControl } from './ColorPaletteControl'
import { ReferenceImageControl } from './ReferenceImageControl'
import { ProviderToggle } from './ProviderToggle'
import { Skeleton } from '@/shared/components/Skeleton'
import type { StyleItem, ProviderItem, QuotaData } from '../api/aiApi'

export interface GenerationFormValues {
  prompt: string
  style: string
  size: string
  provider: string
  category?: string
  quality?: 'standard' | 'high' | 'ultra'
  audience?: string
  batchCount?: number
  colorPalette?: string[]
  textOverlay?: {
    enabled: boolean
    text: string
    position: 'top' | 'center' | 'bottom'
    style: 'minimal' | 'bold' | 'elegant' | 'neon'
  }
  seed?: {
    value: number | null
    locked: boolean
  }
  referenceId?: string
  influenceType?: string
  strength?: string
}

interface GenerationFormProps {
  styles: StyleItem[]
  providers: ProviderItem[]
  categories: { id: string; name: string }[]
  quota: QuotaData | undefined
  isLoadingOptions: boolean
  isGenerating: boolean
  onSubmit: (values: GenerationFormValues) => void
  formValues: GenerationFormValues
  onFormChange: (values: Partial<GenerationFormValues>) => void
}

export function GenerationForm({
  styles,
  providers,
  categories,
  quota,
  isLoadingOptions,
  isGenerating,
  onSubmit,
  formValues,
  onFormChange,
}: GenerationFormProps) {
  const { t } = useTranslation()

  const quotaExceeded = quota ? quota.remaining === 0 : false
  const batchCount = formValues.batchCount ?? 1
  const insufficientCredits = quota ? batchCount > quota.remaining : false

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formValues.prompt || !formValues.style || !formValues.size) return
    onSubmit(formValues)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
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
      <PromptInput
        value={formValues.prompt ?? ''}
        onChange={(prompt) => onFormChange({ prompt })}
      />

      {/* Style */}
      <StyleSelector
        value={formValues.style ?? ''}
        onChange={(style) => onFormChange({ style })}
        styles={styles}
        isLoading={isLoadingOptions}
      />

      {/* Aspect Ratio / Size */}
      <AspectRatioPicker
        value={formValues.size ?? '1080x1920'}
        onChange={(size) => onFormChange({ size })}
      />

      {/* Quality */}
      <QualitySelector
        value={formValues.quality ?? 'high'}
        onChange={(quality) => onFormChange({ quality })}
      />

      {/* Batch */}
      <BatchSelector
        value={formValues.batchCount ?? 1}
        onChange={(batchCount) => onFormChange({ batchCount })}
        remaining={quota?.remaining}
      />

      {/* Audience */}
      <AudienceSelector
        value={formValues.audience ?? 'general'}
        onChange={(audience) => onFormChange({ audience })}
      />

      {/* Advanced Options */}
      <AdvancedOptions>
        <TextOverlayControl
          value={formValues.textOverlay ?? { enabled: false, text: '', position: 'bottom', style: 'minimal' }}
          onChange={(textOverlay) => onFormChange({ textOverlay })}
        />
        <SeedControl
          value={formValues.seed ?? { value: null, locked: false }}
          onChange={(seed) => onFormChange({ seed })}
        />
        <ColorPaletteControl
          colors={formValues.colorPalette ?? []}
          onChange={(colorPalette) => onFormChange({ colorPalette })}
        />
        <ReferenceImageControl
          onReferenceChange={(data) => onFormChange({
            referenceId: data.referenceId,
            influenceType: data.influenceType,
            strength: data.strength,
          })}
        />
      </AdvancedOptions>

      {/* Provider */}
      <div>
        <label className="block text-sm font-medium text-white mb-1.5">
          {t('aiGenerate.form.providerLabel')}
        </label>
        {isLoadingOptions ? (
          <Skeleton className="h-10 w-full rounded-lg" />
        ) : (
          <ProviderToggle
            value={formValues.provider ?? 'gemini'}
            onChange={(provider) => onFormChange({ provider })}
            providers={providers}
          />
        )}
      </div>

      {/* Category (optional — for saving to app) */}
      <div>
        <label className="block text-sm font-medium text-white mb-1.5">
          {t('aiGenerate.form.categoryLabel')}
        </label>
        <select
          value={formValues.category ?? ''}
          onChange={(e) => onFormChange({ category: e.target.value || undefined })}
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
        disabled={isGenerating || quotaExceeded || insufficientCredits || !formValues.prompt || !formValues.style}
        className="w-full py-3 px-6 rounded-lg bg-brand-cyan text-brand-bg font-semibold text-sm flex items-center justify-center gap-2 hover:bg-brand-cyan/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isGenerating && <Loader2 className="w-4 h-4 animate-spin" />}
        {isGenerating ? t('aiGenerate.buttons.generating') : t('aiGenerate.buttons.generate')}
      </button>
    </form>
  )
}
