import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { fetchApps, type AppWithCategories } from '../api/unsplashTopicApi'
import { listCategories } from '@/features/apps-management/api/appsManagementApi'
import { useAssignImage } from '../hooks/useAssignImage'
import type { UnsplashPhoto } from '../api/unsplashTopicApi'

interface AssignToAppPanelProps {
  photo: UnsplashPhoto
  onSuccess: () => void
}

export function AssignToAppPanel({ photo, onSuccess }: AssignToAppPanelProps) {
  const { t } = useTranslation()
  const [selectedAppId, setSelectedAppId] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [isTopRated, setIsTopRated] = useState(false)

  const { data: apps = [], isLoading: appsLoading } = useQuery<AppWithCategories[]>({
    queryKey: ['apps-with-categories'],
    queryFn: fetchApps,
    staleTime: 5 * 60 * 1000,
  })

  const { data: categoriesData = [] } = useQuery({
    queryKey: ['categories', selectedAppId],
    queryFn: () => listCategories(selectedAppId),
    enabled: !!selectedAppId,
    staleTime: 5 * 60 * 1000,
  })
  const categories = categoriesData

  const { mutate, isPending, isDuplicate, isError } = useAssignImage()

  const handleConfirm = () => {
    if (!selectedCategoryId) return
    mutate(
      {
        unsplashId: photo.id,
        imageUrl: photo.urls.full,
        thumbUrl: photo.urls.thumb,
        photographerName: photo.photographer.name,
        photographerUrl: photo.photographer.profileUrl,
        description: photo.description ?? undefined,
        width: photo.width,
        height: photo.height,
        categoryId: selectedCategoryId,
        isTopRated,
      },
      { onSuccess },
    )
  }

  if (appsLoading) {
    return <div className="py-4 text-brand-muted text-sm">{t('unsplash.loading')}</div>
  }

  if (apps.length === 0) {
    return (
      <div className="py-4 text-brand-muted text-sm text-center">{t('unsplash.assign.noApps')}</div>
    )
  }

  return (
    <div className="space-y-4">
      {/* App selector */}
      <div>
        <label className="block text-xs text-brand-muted mb-1">{t('unsplash.assign.selectApp')}</label>
        <select
          value={selectedAppId}
          onChange={(e) => {
            setSelectedAppId(e.target.value)
            setSelectedCategoryId('')
          }}
          className="w-full bg-brand-sidebar border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-cyan"
        >
          <option value="">{t('unsplash.assign.selectApp')}</option>
          {apps.map((app) => (
            <option key={app.id} value={app.id}>
              {app.name}
            </option>
          ))}
        </select>
      </div>

      {/* Category selector */}
      {selectedAppId && (
        <div>
          <label className="block text-xs text-brand-muted mb-1">{t('unsplash.assign.selectCategory')}</label>
          {categories.length === 0 ? (
            <p className="text-brand-muted text-xs py-2">{t('unsplash.assign.noCategories')}</p>
          ) : (
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full bg-brand-sidebar border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-cyan"
            >
              <option value="">{t('unsplash.assign.selectCategory')}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Top Rated checkbox */}
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={isTopRated}
          onChange={(e) => setIsTopRated(e.target.checked)}
          className="w-4 h-4 rounded accent-brand-cyan"
        />
        <span className="text-sm text-white">{t('unsplash.assign.topRated')}</span>
      </label>

      {/* Duplicate inline error */}
      {isDuplicate && (
        <p className="text-amber-400 text-xs">{t('unsplash.assign.duplicate')}</p>
      )}

      {/* Generic error */}
      {isError && !isDuplicate && (
        <p className="text-red-400 text-xs">{t('unsplash.assign.error')}</p>
      )}

      {/* Confirm button */}
      <button
        type="button"
        onClick={handleConfirm}
        disabled={!selectedCategoryId || isPending}
        className="w-full py-2 rounded-lg bg-brand-cyan text-brand-bg text-sm font-semibold hover:bg-brand-cyan/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isPending ? t('unsplash.loading') : t('unsplash.assign.confirm')}
      </button>
    </div>
  )
}
