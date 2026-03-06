import { useState } from 'react'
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
  const [showHistory, setShowHistory] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  const generateMutation = useGenerateImage()
  const { styles, sizes, providers, categories, quota, isLoading: isLoadingOptions } = useAiFormData()

  function handleSubmit(values: GenerationFormValues) {
    setLastFormValues(values)
    generateMutation.mutate(values, {
      onSuccess: (data) => {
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
          onClick={() => setShowHistory(!showHistory)}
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

      {/* Main content: form + preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Form */}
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

        {/* Right: Preview + actions */}
        <div className="space-y-4">
          {/* Loading skeleton during generation */}
          {generateMutation.isPending ? (
            <div className="rounded-xl border border-brand-border bg-brand-card overflow-hidden animate-pulse">
              <div className="w-full h-64 bg-brand-sidebar" />
              <div className="p-4 space-y-2">
                <div className="h-3 bg-brand-sidebar rounded w-3/4" />
                <div className="h-3 bg-brand-sidebar rounded w-1/2" />
              </div>
            </div>
          ) : (
            <GeneratedImagePreview
              image={generatedImage}
              onDownload={() => generatedImage && handleDownload(generatedImage)}
            />
          )}

          {/* Action buttons — shown after generation */}
          {generatedImage && !generateMutation.isPending && (
            <div className="flex gap-2">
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
                {t('aiGenerate.buttons.download')}
              </button>
              <button
                onClick={handleRegenerate}
                disabled={generateMutation.isPending}
                className="py-2.5 px-4 rounded-lg border border-brand-border text-brand-muted text-sm flex items-center justify-center gap-2 hover:text-white hover:border-white/20 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                {t('aiGenerate.buttons.regenerate')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* History panel */}
      {showHistory && (
        <div className="bg-brand-card rounded-2xl border border-brand-border p-6 space-y-4">
          <h2 className="text-white font-semibold">{t('aiGenerate.history.title')}</h2>
          <GenerationHistory
            onAddToApp={(item) => handleAddToApp(item)}
            onDownload={(item) => handleDownload(item)}
          />
        </div>
      )}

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
