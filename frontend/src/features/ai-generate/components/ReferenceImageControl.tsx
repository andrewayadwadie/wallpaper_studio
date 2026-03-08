import { useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Upload, Link, X, Loader2 } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { useReferenceImage } from '../hooks/useReferenceImage'

type Tab = 'none' | 'upload' | 'url'

const INFLUENCE_TYPES = ['colorPalette', 'composition', 'style', 'all'] as const
const STRENGTH_OPTIONS = ['low', 'medium', 'high'] as const

interface ReferenceImageControlProps {
  onReferenceChange: (data: {
    referenceId?: string
    influenceType?: string
    strength?: string
  }) => void
}

export function ReferenceImageControl({ onReferenceChange }: ReferenceImageControlProps) {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<Tab>('none')
  const [influenceType, setInfluenceType] = useState<string>('all')
  const [strength, setStrength] = useState<string>('medium')
  const [urlInput, setUrlInput] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const ref = useReferenceImage()

  function handleTabChange(tab: Tab) {
    setActiveTab(tab)
    if (tab === 'none') {
      ref.clear()
      onReferenceChange({ referenceId: undefined, influenceType: undefined, strength: undefined })
    }
  }

  async function handleFileSelect(file: File) {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) return
    if (file.size > 5 * 1024 * 1024) return

    await ref.uploadFile(file)
    onReferenceChange({ referenceId: ref.referenceId ?? undefined, influenceType, strength })
  }

  async function handleUrlSubmit() {
    if (!urlInput.trim()) return
    await ref.submitUrl(urlInput)
    onReferenceChange({ referenceId: ref.referenceId ?? undefined, influenceType, strength })
  }

  // Update parent when influence/strength changes
  function handleInfluenceChange(type: string) {
    setInfluenceType(type)
    if (ref.referenceId) {
      onReferenceChange({ referenceId: ref.referenceId, influenceType: type, strength })
    }
  }

  function handleStrengthChange(s: string) {
    setStrength(s)
    if (ref.referenceId) {
      onReferenceChange({ referenceId: ref.referenceId, influenceType, strength: s })
    }
  }

  function handleRemove() {
    ref.clear()
    setUrlInput('')
    onReferenceChange({ referenceId: undefined, influenceType: undefined, strength: undefined })
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-white">
        {t('aiGenerate.reference.label')}
      </label>

      {/* Tabs */}
      <div className="flex gap-1 bg-brand-sidebar rounded-lg p-1">
        {(['none', 'upload', 'url'] as Tab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => handleTabChange(tab)}
            className={cn(
              'flex-1 py-1.5 px-3 rounded text-xs font-medium transition-colors flex items-center justify-center gap-1',
              activeTab === tab
                ? 'bg-brand-card text-white'
                : 'text-brand-muted hover:text-white',
            )}
          >
            {tab === 'upload' && <Upload className="w-3 h-3" />}
            {tab === 'url' && <Link className="w-3 h-3" />}
            {t(`aiGenerate.reference.${tab === 'none' ? 'noneTab' : tab === 'upload' ? 'uploadTab' : 'urlTab'}`)}
          </button>
        ))}
      </div>

      {/* Upload tab */}
      {activeTab === 'upload' && !ref.referenceId && (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const file = e.dataTransfer.files[0]
            if (file) handleFileSelect(file)
          }}
          className="border-2 border-dashed border-brand-border rounded-lg p-6 text-center cursor-pointer hover:border-brand-cyan/30 transition-colors"
        >
          {ref.isUploading ? (
            <Loader2 className="w-6 h-6 text-brand-cyan animate-spin mx-auto" />
          ) : (
            <>
              <Upload className="w-6 h-6 text-brand-muted mx-auto mb-2" />
              <p className="text-sm text-brand-muted">{t('aiGenerate.reference.dragDrop')}</p>
              <p className="text-xs text-brand-muted/50 mt-1">JPEG, PNG, WebP — max 5 MB</p>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleFileSelect(file)
            }}
          />
        </div>
      )}

      {/* URL tab */}
      {activeTab === 'url' && !ref.referenceId && (
        <div className="flex gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={t('aiGenerate.reference.urlInput')}
            className="flex-1 px-3 py-2 rounded-lg bg-brand-sidebar border border-brand-border text-white text-sm focus:outline-none focus:border-brand-cyan/50"
          />
          <button
            type="button"
            onClick={handleUrlSubmit}
            disabled={ref.isUploading || !urlInput.trim()}
            className="px-4 py-2 rounded-lg bg-brand-cyan text-brand-bg text-sm font-medium disabled:opacity-50"
          >
            {ref.isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'OK'}
          </button>
        </div>
      )}

      {/* Error */}
      {ref.error && (
        <p className="text-xs text-red-400">{ref.error}</p>
      )}

      {/* Preview */}
      {ref.referenceId && ref.previewUrl && (
        <div className="relative inline-block">
          <img
            src={ref.previewUrl}
            alt="Reference"
            className="w-20 h-20 rounded-lg object-cover border border-brand-border"
          />
          <button
            type="button"
            onClick={handleRemove}
            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Influence type + Strength (only when reference is set) */}
      {ref.referenceId && (
        <div className="space-y-3">
          {/* Influence type */}
          <div>
            <label className="text-xs text-brand-muted mb-1 block">
              {t('aiGenerate.reference.influenceType')}
            </label>
            <div className="flex flex-wrap gap-2">
              {INFLUENCE_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleInfluenceChange(type)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs border transition-colors',
                    influenceType === type
                      ? 'bg-brand-cyan/10 border-brand-cyan text-brand-cyan'
                      : 'border-brand-border text-brand-muted hover:text-white',
                  )}
                >
                  {t(`aiGenerate.reference.${type}`)}
                </button>
              ))}
            </div>
          </div>

          {/* Strength */}
          <div>
            <label className="text-xs text-brand-muted mb-1 block">
              {t('aiGenerate.reference.strength')}
            </label>
            <div className="flex gap-2">
              {STRENGTH_OPTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleStrengthChange(s)}
                  className={cn(
                    'flex-1 py-1.5 rounded-lg text-xs border transition-colors capitalize',
                    strength === s
                      ? 'bg-brand-cyan/10 border-brand-cyan text-brand-cyan'
                      : 'border-brand-border text-brand-muted hover:text-white',
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
