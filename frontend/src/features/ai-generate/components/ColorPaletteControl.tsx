import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'

interface ColorPaletteControlProps {
  colors: string[]
  onChange: (colors: string[]) => void
  maxColors?: number
}

export function ColorPaletteControl({ colors, onChange, maxColors = 4 }: ColorPaletteControlProps) {
  const { t } = useTranslation()

  function handleAddColor() {
    if (colors.length < maxColors) {
      onChange([...colors, '#6366f1'])
    }
  }

  function handleRemoveColor(index: number) {
    onChange(colors.filter((_, i) => i !== index))
  }

  function handleColorChange(index: number, hex: string) {
    const updated = [...colors]
    updated[index] = hex
    onChange(updated)
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-white">
        {t('aiGenerate.colorPalette.label')}
      </label>

      <div className="flex flex-wrap gap-2 items-center">
        {colors.map((color, i) => (
          <div key={i} className="flex items-center gap-1 bg-brand-sidebar rounded-lg px-2 py-1 border border-brand-border">
            <input
              type="color"
              value={color}
              onChange={(e) => handleColorChange(i, e.target.value)}
              className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
            />
            <span className="text-xs text-brand-muted font-mono">{color}</span>
            <button
              type="button"
              onClick={() => handleRemoveColor(i)}
              className="text-brand-muted hover:text-red-400 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}

        {colors.length < maxColors && (
          <button
            type="button"
            onClick={handleAddColor}
            className="text-xs px-3 py-1.5 rounded-lg border border-dashed border-brand-border text-brand-muted hover:text-white hover:border-white/20 transition-colors"
          >
            {t('aiGenerate.colorPalette.addColor')}
          </button>
        )}
      </div>

      <p className="text-xs text-brand-muted">
        {t('aiGenerate.colorPalette.maxColors')}
      </p>
    </div>
  )
}
