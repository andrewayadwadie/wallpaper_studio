import { useTranslation } from 'react-i18next'
import { Construction } from 'lucide-react'

interface PlaceholderPageProps {
  name?: string
}

export default function PlaceholderPage({ name }: PlaceholderPageProps) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="w-16 h-16 rounded-2xl bg-brand-card border border-brand-border flex items-center justify-center mb-6">
        <Construction className="w-8 h-8 text-brand-cyan/60" />
      </div>
      <h2 className="text-xl font-semibold text-white mb-2">
        {name ?? t('placeholder.title')}
      </h2>
      <p className="text-brand-muted text-sm max-w-xs">{t('placeholder.description')}</p>
    </div>
  )
}
