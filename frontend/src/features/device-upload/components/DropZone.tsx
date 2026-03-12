import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Upload } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/bmp',
  'image/tiff',
  'image/webp',
  'image/avif',
  'image/heic',
  'image/svg+xml',
  'image/x-icon',
]
const MAX_SIZE = 10 * 1024 * 1024

interface DropZoneProps {
  onFileValid: (file: File) => void
}

export function DropZone({ onFileValid }: DropZoneProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [multipleHint, setMultipleHint] = useState(false)

  function processFile(file: File | undefined) {
    if (!file) return
    setMultipleHint(false)
    if (ALLOWED_TYPES.indexOf(file.type) === -1) {
      setError(t('upload.error.badType'))
      return
    }
    if (file.size > MAX_SIZE) {
      setError(t('upload.error.tooLarge'))
      return
    }
    setError(null)
    onFileValid(file)
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave() {
    setIsDragging(false)
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)
    const files = e.dataTransfer.files
    if (files.length > 1) {
      setMultipleHint(true)
    }
    processFile(files[0])
  }

  function handleClick() {
    fileInputRef.current?.click()
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    processFile(e.target.files?.[0])
    // Reset input so same file can be re-selected
    e.target.value = ''
  }

  return (
    <div className="w-full">
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'flex flex-col items-center justify-center gap-4 p-12 rounded-2xl border-2 border-dashed cursor-pointer transition-colors',
          isDragging
            ? 'border-brand-cyan bg-brand-cyan/5'
            : 'border-white/20 bg-brand-card hover:border-brand-cyan/50 hover:bg-brand-card/80',
        )}
      >
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-brand-cyan/10">
          <Upload className="w-8 h-8 text-brand-cyan" />
        </div>
        <div className="text-center">
          <p className="text-white font-medium text-lg">{t('upload.dropZone.instruction')}</p>
          <p className="text-brand-muted text-sm mt-1">{t('upload.dropZone.or')}</p>
          <p className="text-brand-cyan text-sm font-medium mt-1">{t('upload.dropZone.browse')}</p>
        </div>
        <p className="text-brand-muted text-xs text-center">{t('upload.dropZone.hint')}</p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleInputChange}
      />

      {multipleHint && !error && (
        <p className="mt-2 text-xs text-amber-400 text-center">{t('upload.dropZone.multipleFiles')}</p>
      )}

      {error && (
        <p className="mt-2 text-sm text-red-400 text-center" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
