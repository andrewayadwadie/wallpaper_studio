import { useTranslation } from 'react-i18next'
import { useClassifications } from '@/features/apps-management/hooks/useClassifications'

interface ClassificationSelectProps {
  appId: string
  categoryId: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export function ClassificationSelect({ appId, categoryId, value, onChange, disabled }: ClassificationSelectProps) {
  const { t } = useTranslation()
  const { data: classifications = [], isLoading } = useClassifications(appId, categoryId)

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="classification-select" className="text-sm font-medium text-white">
        {t('upload.form.classification')}
      </label>
      <select
        id="classification-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || isLoading}
        className="w-full px-3 py-2.5 rounded-lg bg-brand-sidebar border border-white/10 text-white text-sm focus:outline-none focus:border-brand-cyan disabled:opacity-50"
      >
        <option value="">{t('upload.form.classificationPlaceholder')}</option>
        {classifications.map((cls) => (
          <option key={cls.id} value={cls.id}>
            {cls.name}
          </option>
        ))}
      </select>
    </div>
  )
}
