import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'

const RATIOS = [
  { id: '9:16', label: 'portrait', sizeId: '1080x1920' },
  { id: '1:1', label: 'square', sizeId: '1080x1080' },
  { id: '16:9', label: 'landscape', sizeId: '1920x1080' },
  { id: 'custom', label: 'custom', sizeId: '' },
] as const

const DEVICE_PRESETS = [
  { id: 'iphone-16-pro-max', labelKey: 'iphone16ProMax', width: 1320, height: 2868, ratio: '9:16' },
  { id: 'iphone-15', labelKey: 'iphone15', width: 1179, height: 2556, ratio: '9:16' },
  { id: 'iphone-14', labelKey: 'iphone14', width: 1170, height: 2532, ratio: '9:16' },
  { id: 'iphone-se', labelKey: 'iphoneSE', width: 750, height: 1334, ratio: '9:16' },
  { id: 'samsung-s24-ultra', labelKey: 'samsungS24Ultra', width: 1440, height: 3120, ratio: '9:16' },
  { id: 'samsung-s24', labelKey: 'samsungS24', width: 1080, height: 2340, ratio: '9:16' },
  { id: 'samsung-a54', labelKey: 'samsungA54', width: 1080, height: 2340, ratio: '9:16' },
  { id: 'pixel-9-pro', labelKey: 'pixel9Pro', width: 1280, height: 2856, ratio: '9:16' },
  { id: 'pixel-8', labelKey: 'pixel8', width: 1080, height: 2400, ratio: '9:16' },
]

interface AspectRatioPickerProps {
  /** The selected size ID (e.g. '1080x1920') */
  value: string
  onChange: (sizeId: string) => void
}

export function AspectRatioPicker({ value, onChange }: AspectRatioPickerProps) {
  const { t } = useTranslation()
  const [customWidth, setCustomWidth] = useState(1080)
  const [customHeight, setCustomHeight] = useState(1920)

  // Determine selected ratio from sizeId
  const selectedRatio = RATIOS.find((r) => r.sizeId === value)?.id ?? 'custom'
  const isCustom = selectedRatio === 'custom'

  function handleRatioClick(ratio: (typeof RATIOS)[number]) {
    if (ratio.id === 'custom') {
      onChange(`${customWidth}x${customHeight}`)
    } else {
      onChange(ratio.sizeId)
    }
  }

  function handleDevicePreset(preset: (typeof DEVICE_PRESETS)[number]) {
    const sizeId = RATIOS.find((r) => r.id === preset.ratio)?.sizeId
    if (sizeId) onChange(sizeId)
  }

  function handleCustomChange(w: number, h: number) {
    setCustomWidth(w)
    setCustomHeight(h)
    onChange(`${w}x${h}`)
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-white">
        {t('aiGenerate.aspectRatio.label')}
      </label>

      {/* Ratio cards */}
      <div className="grid grid-cols-4 gap-2">
        {RATIOS.map((ratio) => (
          <button
            key={ratio.id}
            type="button"
            onClick={() => handleRatioClick(ratio)}
            className={cn(
              'py-2.5 px-3 rounded-lg text-sm font-medium border transition-colors text-center',
              (ratio.id === 'custom' ? isCustom : ratio.sizeId === value)
                ? 'bg-brand-cyan/10 border-brand-cyan text-brand-cyan'
                : 'border-brand-border text-brand-muted hover:text-white hover:border-white/20',
            )}
          >
            {t(`aiGenerate.aspectRatio.${ratio.label}`)}
          </button>
        ))}
      </div>

      {/* Custom inputs */}
      {isCustom && (
        <div className="flex gap-3 items-center">
          <div className="flex-1">
            <label className="text-xs text-brand-muted mb-1 block">
              {t('aiGenerate.aspectRatio.customWidth')}
            </label>
            <input
              type="number"
              min={100}
              max={4096}
              value={customWidth}
              onChange={(e) => handleCustomChange(Number(e.target.value), customHeight)}
              className="w-full px-3 py-2 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50"
            />
          </div>
          <span className="text-brand-muted mt-5">×</span>
          <div className="flex-1">
            <label className="text-xs text-brand-muted mb-1 block">
              {t('aiGenerate.aspectRatio.customHeight')}
            </label>
            <input
              type="number"
              min={100}
              max={4096}
              value={customHeight}
              onChange={(e) => handleCustomChange(customWidth, Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50"
            />
          </div>
        </div>
      )}

      {/* Device presets */}
      <div>
        <label className="text-xs text-brand-muted mb-1 block">
          {t('aiGenerate.aspectRatio.devicePreset')}
        </label>
        <select
          onChange={(e) => {
            const preset = DEVICE_PRESETS.find((p) => p.id === e.target.value)
            if (preset) handleDevicePreset(preset)
          }}
          defaultValue=""
          className="w-full px-3 py-2 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50"
        >
          <option value="" disabled>
            {t('aiGenerate.aspectRatio.devicePreset')}
          </option>
          {DEVICE_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {t(`aiGenerate.aspectRatio.devices.${preset.labelKey}`)}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
