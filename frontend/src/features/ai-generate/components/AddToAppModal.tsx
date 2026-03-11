import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X, Loader2 } from 'lucide-react'
import aiApi from '../api/aiApi'

interface AddToAppModalProps {
  isOpen: boolean
  onClose: () => void
  generatedImageId: string
  onSuccess: () => void
}

export function AddToAppModal({ isOpen, onClose, generatedImageId, onSuccess }: AddToAppModalProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [selectedAppId, setSelectedAppId] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [topRated, setTopRated] = useState(false)
  const [validationError, setValidationError] = useState('')

  const appsQuery = useQuery({
    queryKey: ['apps'],
    queryFn: () => aiApi.getApps(),
    enabled: isOpen,
  })

  const categoriesQuery = useQuery({
    queryKey: ['categories', selectedAppId],
    queryFn: () => aiApi.getCategoriesForApp(selectedAppId),
    enabled: isOpen && !!selectedAppId,
  })

  const saveMutation = useMutation({
    mutationFn: () =>
      aiApi.saveToApp({
        generatedImageId,
        categoryId: selectedCategoryId,
        isTopRated: topRated,
      }),
    onSuccess: () => {
      // Invalidate category counts and image grids so Manage Apps updates immediately
      void queryClient.invalidateQueries({ queryKey: ['images', selectedCategoryId] })
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
      void queryClient.invalidateQueries({ queryKey: ['apps'] })
      void queryClient.invalidateQueries({ queryKey: ['apps-with-categories'] })
      onSuccess()
      onClose()
    },
  })

  if (!isOpen) return null

  function handleConfirm() {
    if (!selectedAppId) {
      setValidationError(t('aiGenerate.validation.appRequired'))
      return
    }
    setValidationError('')
    saveMutation.mutate()
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-brand-card rounded-2xl border border-brand-border w-full max-w-md p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-white font-semibold text-lg">{t('aiGenerate.addToAppModal.title')}</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-brand-muted hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* App selector */}
        <div>
          <label className="block text-sm font-medium text-white mb-1.5">
            {t('aiGenerate.addToAppModal.appLabel')}
          </label>
          <select
            value={selectedAppId}
            onChange={(e) => {
              setSelectedAppId(e.target.value)
              setSelectedCategoryId('')
              setValidationError('')
            }}
            disabled={appsQuery.isLoading}
            className="w-full px-4 py-2.5 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50 transition-colors"
          >
            <option value="">{t('aiGenerate.addToAppModal.appPlaceholder')}</option>
            {appsQuery.data?.map((app) => (
              <option key={app.id} value={app.id}>
                {app.name}
              </option>
            ))}
          </select>
          {validationError && (
            <p className="text-xs text-red-400 mt-1">{validationError}</p>
          )}
        </div>

        {/* Category selector */}
        <div>
          <label className="block text-sm font-medium text-white mb-1.5">
            {t('aiGenerate.addToAppModal.categoryLabel')}
          </label>
          <select
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
            disabled={!selectedAppId || categoriesQuery.isLoading}
            className="w-full px-4 py-2.5 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50 transition-colors"
          >
            <option value="">{t('aiGenerate.addToAppModal.categoryPlaceholder')}</option>
            {categoriesQuery.data?.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Top Rated checkbox */}
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={topRated}
            onChange={(e) => setTopRated(e.target.checked)}
            className="w-4 h-4 rounded accent-brand-cyan"
          />
          <span className="text-sm text-white">{t('aiGenerate.addToAppModal.topRatedLabel')}</span>
        </label>

        {/* Error from mutation */}
        {saveMutation.isError && (
          <p className="text-sm text-red-400">{t('aiGenerate.addToAppModal.error')}</p>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-brand-border text-brand-muted hover:text-white hover:border-white/20 text-sm font-medium transition-colors"
          >
            {t('aiGenerate.addToAppModal.cancel')}
          </button>
          <button
            onClick={handleConfirm}
            disabled={saveMutation.isPending}
            className="flex-1 py-2.5 rounded-lg bg-brand-cyan text-brand-bg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-brand-cyan/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {saveMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {t('aiGenerate.addToAppModal.confirm')}
          </button>
        </div>
      </div>
    </div>
  )
}
