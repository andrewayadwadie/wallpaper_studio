import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Sparkles } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { prependWallpaperSystemPrompt } from '../utils/buildEnrichedPrompt'

interface PromptInputProps {
  value: string
  onChange: (value: string) => void
}

export function PromptInput({ value, onChange }: PromptInputProps) {
  const { t } = useTranslation()
  const [isFocused, setIsFocused] = useState(false)

  const hasSubjectMood = value.length >= 20

  function handleAIEnhance() {
    const enhanced = prependWallpaperSystemPrompt(value)
    onChange(enhanced)
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-white">
          {t('aiGenerate.prompt.label')}
        </label>
        <button
          type="button"
          onClick={handleAIEnhance}
          className="text-xs px-3 py-1 rounded-full bg-brand-purple/20 text-brand-purple hover:bg-brand-purple/30 transition-colors flex items-center gap-1"
        >
          <Sparkles className="w-3 h-3" />
          {t('aiGenerate.prompt.aiEnhance')}
        </button>
      </div>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        rows={4}
        placeholder={t('aiGenerate.prompt.placeholder')}
        className={cn(
          'w-full px-4 py-3 rounded-lg bg-brand-sidebar border text-white placeholder:text-brand-muted text-sm resize-none focus:outline-none transition-colors',
          isFocused ? 'border-brand-cyan/50' : 'border-brand-border',
        )}
      />

      <div className="flex items-center gap-3 text-xs">
        <span className={value.length > 0 ? 'text-green-400' : 'text-brand-muted'}>
          {value.length > 0 ? '✓' : '○'} {t('aiGenerate.prompt.checklist.promptWritten')}
        </span>
        <span className={hasSubjectMood ? 'text-green-400' : 'text-brand-muted'}>
          {hasSubjectMood ? '✓' : '○'} {t('aiGenerate.prompt.checklist.subjectMood')}
        </span>
      </div>
    </div>
  )
}
