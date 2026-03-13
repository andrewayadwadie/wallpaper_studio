import { useState, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, PlusSquare, History, ArrowLeft } from 'lucide-react'
import { GenerationForm, type GenerationFormValues } from '@/features/ai-generate/components/GenerationForm'
import { GeneratedImagePreview } from '@/features/ai-generate/components/GeneratedImagePreview'
import { GenerationHistory } from '@/features/ai-generate/components/GenerationHistory'
import { AddToAppModal } from '@/features/ai-generate/components/AddToAppModal'
import { GenerateModal } from '@/features/ai-generate/components/GenerateModal'
import { StatsRow } from '@/features/ai-generate/components/StatsRow'
import { QuotaBar } from '@/features/ai-generate/components/QuotaBar'
import { useAiFormData } from '@/features/ai-generate/hooks/useGenerateImage'
import { useBatchGenerate } from '@/features/ai-generate/hooks/useBatchGenerate'
import { buildEnrichedPrompt } from '@/features/ai-generate/utils/buildEnrichedPrompt'
import type { GeneratedImageData, HistoryItem } from '@/features/ai-generate/api/aiApi'

function downloadImage(url: string, id: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = `wallpaper-${id}.png`
  a.target = '_blank'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

const DEFAULT_FORM: GenerationFormValues = {
  prompt: '',
  style: '',
  size: '1080x1920',
  provider: 'gemini',
  quality: 'high',
  audience: 'general',
  batchCount: 1,
  colorPalette: [],
  textOverlay: { enabled: false, text: '', position: 'bottom', style: 'minimal' },
  seed: { value: null, locked: false },
}

export default function AiGeneratePage() {
  const { t } = useTranslation()
  const [generatedImage, setGeneratedImage] = useState<GeneratedImageData | null>(null)
  const [formValues, setFormValues] = useState<GenerationFormValues>(DEFAULT_FORM)
  const [showHistory, setShowHistory] = useState(false)
  const [isAddToAppOpen, setIsAddToAppOpen] = useState(false)
  const [addToAppImageId, setAddToAppImageId] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [generationTimes, setGenerationTimes] = useState<number[]>([])

  const batch = useBatchGenerate()
  const { styles, providers, categories, quota, isLoading: isLoadingOptions } = useAiFormData()

  const avgGenerationTime = useMemo(() => {
    if (generationTimes.length === 0) return 0
    return Math.round(generationTimes.reduce((a, b) => a + b, 0) / generationTimes.length)
  }, [generationTimes])

  const handleFormChange = useCallback((partial: Partial<GenerationFormValues>) => {
    setFormValues((prev) => ({ ...prev, ...partial }))
  }, [])

  async function handleSubmit(values: GenerationFormValues) {
    const enrichedPrompt = buildEnrichedPrompt({
      prompt: values.prompt,
      quality: values.quality ?? 'high',
      audience: values.audience,
      colorPalette: values.colorPalette,
      textOverlay: values.textOverlay,
      seed: values.seed,
    })

    const request = {
      prompt: enrichedPrompt,
      style: values.style,
      size: values.size,
      provider: values.provider,
      category: values.category,
      referenceId: values.referenceId,
      influenceType: values.influenceType,
      strength: values.strength,
    }

    const batchCount = values.batchCount ?? 1
    const startTime = performance.now()

    const { results } = await batch.generate(request, batchCount)

    const duration = Math.round(performance.now() - startTime)
    if (results.length > 0) {
      setGenerationTimes((prev) => [...prev, duration])
      setGeneratedImage(results[results.length - 1])
      setSuccessMessage(
        batchCount > 1
          ? t('aiGenerate.toast.generateSuccess') + ` (${results.length}/${batchCount})`
          : t('aiGenerate.toast.generateSuccess'),
      )
      setTimeout(() => setSuccessMessage(''), 3000)
    }

    // Reset seed if not locked
    if (!values.seed?.locked) {
      setFormValues((prev) => ({ ...prev, seed: { value: null, locked: false } }))
    }
  }

  function handleDownload(image: GeneratedImageData | HistoryItem) {
    downloadImage(image.cloudinaryUrl, image.id)
  }

  function handleAddToApp(image: GeneratedImageData | HistoryItem) {
    setAddToAppImageId(image.id)
    setIsAddToAppOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">{t('aiGenerate.pageTitle')}</h1>
        <button
          onClick={() => setShowHistory((h) => !h)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-brand-border text-brand-muted hover:text-white hover:border-white/20 text-sm transition-colors"
        >
          {showHistory ? <ArrowLeft className="w-4 h-4" /> : <History className="w-4 h-4" />}
          {showHistory ? t('aiGenerate.buttons.backToGenerate') : t('aiGenerate.history.title')}
        </button>
      </div>

      {/* Success toast */}
      {successMessage && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3">
          <p className="text-sm text-green-400">{successMessage}</p>
        </div>
      )}

      {/* Error */}
      {batch.errors.length > 0 && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3">
          <p className="text-sm text-red-400">
            {batch.errors[0]?.message ?? t('aiGenerate.toast.generateError')}
          </p>
        </div>
      )}

      {/* Stats row */}
      <StatsRow
        quota={quota}
        historyTotal={quota?.used ?? 0}
        avgGenerationTime={avgGenerationTime}
      />

      {/* Quota bar */}
      {quota && <QuotaBar quota={quota} />}

      {/* History view */}
      {showHistory && (
        <GenerationHistory
          onAddToApp={handleAddToApp}
          onDownload={handleDownload}
        />
      )}

      {/* Main content: form + sidebar */}
      {!showHistory && <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Form */}
        <div className="lg:col-span-2">
          <div className="bg-brand-card rounded-2xl border border-brand-border p-6">
            <GenerationForm
              styles={styles}
              providers={providers}
              categories={categories}
              quota={quota}
              isLoadingOptions={isLoadingOptions}
              isGenerating={batch.isGenerating}
              onSubmit={handleSubmit}
              formValues={formValues}
              onFormChange={handleFormChange}
            />
          </div>

          {/* Preview on mobile */}
          <div className="mt-6 lg:hidden space-y-4">
            {batch.isGenerating ? (
              <div className="rounded-xl border border-brand-border bg-brand-card overflow-hidden animate-pulse">
                <div className="w-full h-64 bg-brand-sidebar" />
              </div>
            ) : (
              <GeneratedImagePreview
                image={generatedImage}
                onDownload={() => generatedImage && handleDownload(generatedImage)}
              />
            )}

            {generatedImage && !batch.isGenerating && (
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => handleAddToApp(generatedImage)}
                  className="flex-1 min-w-fit py-2.5 px-4 rounded-lg bg-brand-cyan text-brand-bg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-brand-cyan/90 transition-colors"
                >
                  <PlusSquare className="w-4 h-4" />
                  {t('aiGenerate.buttons.addToApp')}
                </button>
                <button
                  onClick={() => handleDownload(generatedImage)}
                  className="py-2.5 px-4 rounded-lg border border-brand-border text-white text-sm flex items-center justify-center gap-2 hover:bg-white/5 transition-colors"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Sidebar */}
        <div className="space-y-4">
          {/* Preview on desktop */}
          <div className="hidden lg:block">
            {batch.isGenerating ? (
              <div className="rounded-xl border border-brand-border bg-brand-card overflow-hidden animate-pulse">
                <div className="w-full h-64 bg-brand-sidebar" />
              </div>
            ) : (
              <GeneratedImagePreview
                image={generatedImage}
                onDownload={() => generatedImage && handleDownload(generatedImage)}
              />
            )}

            {generatedImage && !batch.isGenerating && (
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => handleAddToApp(generatedImage)}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-brand-cyan text-brand-bg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-brand-cyan/90 transition-colors"
                >
                  <PlusSquare className="w-4 h-4" />
                  {t('aiGenerate.buttons.addToApp')}
                </button>
                <button
                  onClick={() => handleDownload(generatedImage)}
                  className="py-2.5 px-4 rounded-lg border border-brand-border text-white text-sm flex items-center justify-center gap-2 hover:bg-white/5 transition-colors"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Tips card */}
          <div className="bg-brand-card rounded-lg border border-brand-border p-4">
            <h3 className="text-white font-semibold mb-3">{t('aiGenerate.tips.title')}</h3>
            <div className="space-y-2 text-xs text-brand-muted">
              <p>• {t('aiGenerate.tips.tip1')}</p>
              <p>• {t('aiGenerate.tips.tip2')}</p>
              <p>• {t('aiGenerate.tips.tip3')}</p>
            </div>
          </div>
        </div>
      </div>}

      {/* Generate modal */}
      <GenerateModal
        isOpen={batch.isGenerating}
        isComplete={batch.isComplete}
        onClose={() => batch.reset()}
        batchIndex={batch.currentIndex}
        batchTotal={batch.totalCount}
      />

      {/* Add to App modal */}
      <AddToAppModal
        isOpen={isAddToAppOpen}
        onClose={() => setIsAddToAppOpen(false)}
        generatedImageId={addToAppImageId}
        onSuccess={() => {
          setSuccessMessage(t('aiGenerate.toast.addToAppSuccess'))
          setTimeout(() => setSuccessMessage(''), 3000)
        }}
      />
    </div>
  )
}
