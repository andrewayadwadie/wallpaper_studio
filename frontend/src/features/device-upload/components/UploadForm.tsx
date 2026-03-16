import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { listApps, listCategories } from '@/features/apps-management/api/appsManagementApi'
import type { CategoryType } from '@/features/apps-management/api/appsManagementApi'
import type { MediaType } from './MediaTypeSelector'
import { ClassificationSelect } from './ClassificationSelect'

interface UploadFormProps {
  onSubmit: (categoryId: string, isTopRated: boolean, classificationId?: string) => void
  isUploading: boolean
  submitLabel?: string
  mediaType?: MediaType
}

/** Map media type to allowed category types */
function allowedCategoryTypes(mediaType: MediaType): CategoryType[] {
  if (mediaType === 'video') return ['VIDEOS']
  return ['IMAGES', 'IMAGE_CLASSIFICATION']
}

export function UploadForm({ onSubmit, isUploading, submitLabel, mediaType = 'image' }: UploadFormProps) {
  const { t } = useTranslation()
  const [selectedAppId, setSelectedAppId] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [selectedClassificationId, setSelectedClassificationId] = useState('')
  const [isTopRated, setIsTopRated] = useState(false)

  const { data: apps = [], isLoading: appsLoading } = useQuery({
    queryKey: ['apps'],
    queryFn: listApps,
  })

  const { data: allCategories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories', selectedAppId],
    queryFn: () => listCategories(selectedAppId),
    enabled: !!selectedAppId,
  })

  // Filter categories by mediaType
  const allowed = allowedCategoryTypes(mediaType)
  const categories = allCategories.filter((cat) => {
    // If the category has no type field (legacy), treat as IMAGES
    const catType = cat.type ?? 'IMAGES'
    return allowed.includes(catType)
  })

  // Determine if selected category is IMAGE_CLASSIFICATION
  const selectedCategory = categories.find((c) => c.id === selectedCategoryId)
  const isClassificationCategory = selectedCategory?.type === 'IMAGE_CLASSIFICATION'

  // Reset category when app changes
  useEffect(() => {
    setSelectedCategoryId('')
    setSelectedClassificationId('')
  }, [selectedAppId])

  // Reset category when mediaType changes (categories filter changes)
  useEffect(() => {
    setSelectedCategoryId('')
    setSelectedClassificationId('')
  }, [mediaType])

  // Reset classification when category changes
  useEffect(() => {
    setSelectedClassificationId('')
  }, [selectedCategoryId])

  // Disable submit when classification required but not selected
  const classificationRequired = isClassificationCategory && !selectedClassificationId
  const canSubmit = !!selectedCategoryId && !classificationRequired && !isUploading

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return
    onSubmit(
      selectedCategoryId,
      isTopRated,
      isClassificationCategory ? selectedClassificationId : undefined,
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6 rounded-xl bg-brand-card border border-white/10">
      {/* App selector */}
      <div className="flex flex-col gap-2">
        <label htmlFor="app-select" className="text-sm font-medium text-white">
          {t('upload.form.app')}
        </label>
        <select
          id="app-select"
          value={selectedAppId}
          onChange={(e) => setSelectedAppId(e.target.value)}
          disabled={appsLoading || isUploading}
          className="w-full px-3 py-2.5 rounded-lg bg-brand-sidebar border border-white/10 text-white text-sm focus:outline-none focus:border-brand-cyan disabled:opacity-50"
        >
          <option value="">{t('upload.form.appPlaceholder')}</option>
          {apps.map((app) => (
            <option key={app.id} value={app.id}>
              {app.name}
            </option>
          ))}
        </select>
      </div>

      {/* Category selector */}
      <div className="flex flex-col gap-2">
        <label htmlFor="category-select" className="text-sm font-medium text-white">
          {t('upload.form.category')}
        </label>
        <select
          id="category-select"
          value={selectedCategoryId}
          onChange={(e) => setSelectedCategoryId(e.target.value)}
          disabled={!selectedAppId || categoriesLoading || isUploading}
          className="w-full px-3 py-2.5 rounded-lg bg-brand-sidebar border border-white/10 text-white text-sm focus:outline-none focus:border-brand-cyan disabled:opacity-50"
        >
          <option value="">{t('upload.form.categoryPlaceholder')}</option>
          {categories.length === 0 && selectedAppId && !categoriesLoading ? (
            <option value="" disabled>
              {t('upload.form.categoryEmpty')}
            </option>
          ) : (
            categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Classification selector — only for IMAGE_CLASSIFICATION categories */}
      {isClassificationCategory && selectedAppId && selectedCategoryId && (
        <ClassificationSelect
          appId={selectedAppId}
          categoryId={selectedCategoryId}
          value={selectedClassificationId}
          onChange={setSelectedClassificationId}
          disabled={isUploading}
        />
      )}

      {/* Top Rated checkbox */}
      <div className="flex items-center gap-3">
        <input
          id="top-rated"
          type="checkbox"
          checked={isTopRated}
          onChange={(e) => setIsTopRated(e.target.checked)}
          disabled={isUploading}
          className="w-4 h-4 accent-brand-cyan cursor-pointer"
        />
        <label htmlFor="top-rated" className="text-sm text-white cursor-pointer">
          {t('upload.form.topRated')}
        </label>
      </div>

      {/* Submit button */}
      <button
        type="submit"
        disabled={!canSubmit}
        className="w-full py-3 rounded-lg bg-brand-cyan text-brand-bg font-semibold text-sm transition-opacity disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90"
      >
        {isUploading ? t('upload.form.uploading') : (submitLabel ?? t('upload.form.submit'))}
      </button>
    </form>
  )
}
