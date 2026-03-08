import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, RefreshCw, PlusSquare, History } from 'lucide-react'
import { GenerationForm, type GenerationFormValues } from '@/features/ai-generate/components/GenerationForm'
import { GeneratedImagePreview } from '@/features/ai-generate/components/GeneratedImagePreview'
import { AddToAppModal } from '@/features/ai-generate/components/AddToAppModal'
import { GenerationHistory } from '@/features/ai-generate/components/GenerationHistory'
import { useGenerateImage, useAiFormData } from '@/features/ai-generate/hooks/useGenerateImage'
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

export default function AiGeneratePage() {
  const { t } = useTranslation()
  const [generatedImage, setGeneratedImage] = useState<GeneratedImageData | null>(null)
  const [lastFormValues, setLastFormValues] = useState<GenerationFormValues | undefined>()
  const [isAddToAppOpen, setIsAddToAppOpen] = useState(false)
  const [addToAppImageId, setAddToAppImageId] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [generationTimes, setGenerationTimes] = useState<number[]>([])

  const generateMutation = useGenerateImage()
  const { styles, sizes, providers, categories, quota, isLoading: isLoadingOptions } = useAiFormData()

  // Calculate average generation time
  const avgGenerationTime = useMemo(() => {
    if (generationTimes.length === 0) return 0
    return Math.round(generationTimes.reduce((a, b) => a + b, 0) / generationTimes.length)
  }, [generationTimes])

  function handleSubmit(values: GenerationFormValues) {
    setLastFormValues(values)
    const startTime = performance.now()
    generateMutation.mutate(values, {
      onSuccess: (data) => {
        const endTime = performance.now()
        const duration = Math.round(endTime - startTime)
        setGenerationTimes((prev) => [...prev, duration])
        setGeneratedImage(data)
        setSuccessMessage(t('aiGenerate.toast.generateSuccess'))
        setTimeout(() => setSuccessMessage(''), 3000)
      },
    })
  }

  function handleRegenerate() {
    if (lastFormValues) handleSubmit(lastFormValues)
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
          onClick={() => setGeneratedImage(null)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-brand-border text-brand-muted hover:text-white hover:border-white/20 text-sm transition-colors"
        >
          <History className="w-4 h-4" />
          {t('aiGenerate.history.title')}
        </button>
      </div>

      {/* Success toast */}
      {successMessage && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3">
          <p className="text-sm text-green-400">{successMessage}</p>
        </div>
      )}

      {/* Error from generate mutation */}
      {generateMutation.isError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3">
          <p className="text-sm text-red-400">
            {generateMutation.error?.message ?? t('aiGenerate.toast.generateError')}
          </p>
        </div>
      )}

      {/* Stats row (placeholder for future components: StatsRow, QuotaBar) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-brand-card rounded-lg border border-brand-border p-4">
          <p className="text-brand-muted text-sm">{t('aiGenerate.stats.totalGenerated')}</p>
          <p className="text-white text-2xl font-bold mt-2">0</p>
        </div>
        <div className="bg-brand-card rounded-lg border border-brand-border p-4">
          <p className="text-brand-muted text-sm">{t('aiGenerate.stats.creditsUsed')}</p>
          <p className="text-white text-2xl font-bold mt-2">{quota?.used || 0}/{quota?.limit || 50}</p>
        </div>
        <div className="bg-brand-card rounded-lg border border-brand-border p-4">
          <p className="text-brand-muted text-sm">{t('aiGenerate.stats.avgQualityScore')}</p>
          <p className="text-white text-2xl font-bold mt-2">94%</p>
        </div>
        <div className="bg-brand-card rounded-lg border border-brand-border p-4">
          <p className="text-brand-muted text-sm">{t('aiGenerate.stats.avgGenerationTime')}</p>
          <p className="text-white text-2xl font-bold mt-2">{avgGenerationTime}ms</p>
        </div>
      </div>

      {/* Quota bar (placeholder) */}
      {quota && (
        <div className="bg-brand-card rounded-lg border border-brand-border p-4">
          <p className="text-brand-muted text-sm mb-3">{t('aiGenerate.quotaBar.title')}</p>
          <div className="w-full bg-brand-sidebar rounded-full h-2 overflow-hidden">
            <div
              className={`h-full transition-colors ${
                quota.remaining === 0 ? 'bg-red-500' : quota.remaining <= 10 ? 'bg-yellow-500' : 'bg-brand-cyan'
              }`}
              style={{ width: `${(quota.used / quota.limit) * 100}%` }}
            />
          </div>
          <p className="text-white text-sm mt-2">
            {quota.used}/{quota.limit} {t('aiGenerate.quotaBar.title')}
          </p>
        </div>
      )}

      {/* Main content: form + preview + sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Form */}
        <div className="lg:col-span-2">
          <div className="bg-brand-card rounded-2xl border border-brand-border p-6">
            <GenerationForm
              styles={styles}
              sizes={sizes}
              providers={providers}
              categories={categories}
              quota={quota}
              isLoadingOptions={isLoadingOptions}
              isGenerating={generateMutation.isPending}
              onSubmit={handleSubmit}
              defaultValues={lastFormValues}
            />
          </div>

          {/* Preview + actions below form on mobile */}
          <div className="mt-6 lg:hidden space-y-4">
            {generateMutation.isPending ? (
              <div className="rounded-xl border border-brand-border bg-brand-card overflow-hidden animate-pulse">
                <div className="w-full h-64 bg-brand-sidebar" />
              </div>
            ) : (
              <GeneratedImagePreview
                image={generatedImage}
                onDownload={() => generatedImage && handleDownload(generatedImage)}
              />
            )}

            {generatedImage && !generateMutation.isPending && (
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

        {/* Right: Sidebar with preview, readiness, recent outputs, tips */}
        <div className="space-y-4">
          {/* Preview on desktop only */}
          <div className="hidden lg:block">
            {generateMutation.isPending ? (
              <div className="rounded-xl border border-brand-border bg-brand-card overflow-hidden animate-pulse">
                <div className="w-full h-64 bg-brand-sidebar" />
              </div>
            ) : (
              <GeneratedImagePreview
                image={generatedImage}
                onDownload={() => generatedImage && handleDownload(generatedImage)}
              />
            )}

            {generatedImage && !generateMutation.isPending && (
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

          {/* Readiness checklist (placeholder) */}
          <div className="bg-brand-card rounded-lg border border-brand-border p-4">
            <h3 className="text-white font-semibold mb-3">{t('aiGenerate.readiness.title')}</h3>
            <div className="space-y-2 text-sm">
              <p className="text-brand-muted">✓ {t('aiGenerate.readiness.promptWritten')}</p>
              <p className="text-brand-muted">✓ {t('aiGenerate.readiness.aspectRatioSelected')}</p>
              <p className="text-red-400">✗ {t('aiGenerate.readiness.styleSelected')}</p>
              <p className="text-brand-muted">✓ {t('aiGenerate.readiness.qualitySet')}</p>
            </div>
          </div>

          {/* Recent outputs (placeholder) */}
          <div className="bg-brand-card rounded-lg border border-brand-border p-4">
            <h3 className="text-white font-semibold mb-3">{t('aiGenerate.recentOutputs.title')}</h3>
            <p className="text-brand-muted text-sm">{t('aiGenerate.recentOutputs.empty')}</p>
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
      </div>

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
