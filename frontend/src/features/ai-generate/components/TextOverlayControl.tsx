import { useTranslation } from 'react-i18next'

interface TextOverlayState {
  enabled: boolean
  text: string
  position: 'top' | 'center' | 'bottom'
  style: 'minimal' | 'bold' | 'elegant' | 'neon'
}

interface TextOverlayControlProps {
  value: TextOverlayState
  onChange: (value: TextOverlayState) => void
}

export function TextOverlayControl({ value, onChange }: TextOverlayControlProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-3">
      {/* Toggle */}
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
          className="w-4 h-4 rounded border-brand-border bg-brand-sidebar text-brand-cyan focus:ring-brand-cyan/50"
        />
        <span className="text-sm font-medium text-white">
          {t('aiGenerate.textOverlay.toggle')}
        </span>
      </label>

      {value.enabled && (
        <div className="space-y-3 pl-6">
          {/* Text input */}
          <div>
            <label className="text-xs text-brand-muted mb-1 block">
              {t('aiGenerate.textOverlay.textInput')}
            </label>
            <input
              type="text"
              value={value.text}
              onChange={(e) => onChange({ ...value, text: e.target.value })}
              placeholder={t('aiGenerate.textOverlay.textPlaceholder')}
              maxLength={100}
              className="w-full px-3 py-2 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50"
            />
          </div>

          {/* Position */}
          <div>
            <label className="text-xs text-brand-muted mb-1 block">
              {t('aiGenerate.textOverlay.position')}
            </label>
            <select
              value={value.position}
              onChange={(e) =>
                onChange({ ...value, position: e.target.value as TextOverlayState['position'] })
              }
              className="w-full px-3 py-2 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50"
            >
              <option value="top">{t('aiGenerate.textOverlay.positionTop')}</option>
              <option value="center">{t('aiGenerate.textOverlay.positionCenter')}</option>
              <option value="bottom">{t('aiGenerate.textOverlay.positionBottom')}</option>
            </select>
          </div>

          {/* Style */}
          <div>
            <label className="text-xs text-brand-muted mb-1 block">
              {t('aiGenerate.textOverlay.style')}
            </label>
            <select
              value={value.style}
              onChange={(e) =>
                onChange({ ...value, style: e.target.value as TextOverlayState['style'] })
              }
              className="w-full px-3 py-2 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50"
            >
              <option value="minimal">{t('aiGenerate.textOverlay.styleMinimal')}</option>
              <option value="bold">{t('aiGenerate.textOverlay.styleBold')}</option>
              <option value="elegant">{t('aiGenerate.textOverlay.styleElegant')}</option>
              <option value="neon">{t('aiGenerate.textOverlay.styleNeon')}</option>
            </select>
          </div>
        </div>
      )}
    </div>
  )
}
