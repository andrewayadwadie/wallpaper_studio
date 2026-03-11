import { useTranslation } from 'react-i18next'
import type { QuotaData } from '../api/aiApi'

interface StatsRowProps {
  quota: QuotaData | undefined
  historyTotal: number
  avgGenerationTime: number
}

export function StatsRow({ quota, historyTotal, avgGenerationTime }: StatsRowProps) {
  const { t } = useTranslation()

  const stats = [
    {
      label: t('aiGenerate.stats.totalGenerated'),
      value: historyTotal.toString(),
    },
    {
      label: t('aiGenerate.stats.creditsUsed'),
      value: `${quota?.used ?? 0}/${quota?.limit ?? 50}`,
    },
    {
      label: t('aiGenerate.stats.avgQualityScore'),
      value: '94%',
    },
    {
      label: t('aiGenerate.stats.avgGenerationTime'),
      value: avgGenerationTime > 0 ? `${(avgGenerationTime / 1000).toFixed(1)}s` : '—',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="bg-brand-card rounded-lg border border-brand-border p-4"
        >
          <p className="text-brand-muted text-sm">{stat.label}</p>
          <p className="text-white text-2xl font-bold mt-2">{stat.value}</p>
        </div>
      ))}
    </div>
  )
}
