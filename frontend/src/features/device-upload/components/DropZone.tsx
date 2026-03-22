import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Upload, Film } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { MediaType } from './MediaTypeSelector'

interface DropZoneProps {
  onFilesAdded: (files: File[]) => void
  mediaType?: MediaType
}

const IMAGE_ACCEPT = 'image/*'
const VIDEO_ACCEPT = 'video/mp4,video/webm,video/quicktime,video/x-msvideo,video/x-matroska'

export function DropZone({ onFilesAdded, mediaType = 'image' }: DropZoneProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const isVideo = mediaType === 'video'
  const accept = isVideo ? VIDEO_ACCEPT : IMAGE_ACCEPT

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
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      onFilesAdded(files)
    }
  }

  function handleClick() {
    fileInputRef.current?.click()
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (files.length > 0) {
      onFilesAdded(files)
    }
    // Reset input so same file can be re-selected
    e.target.value = ''
  }

  const IconComponent = isVideo ? Film : Upload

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
          <IconComponent className="w-8 h-8 text-brand-cyan" />
        </div>
        <div className="text-center">
          <p className="text-white font-medium text-lg">{t('upload.dropZone.instruction')}</p>
          <p className="text-brand-muted text-sm mt-1">{t('upload.dropZone.or')}</p>
          <p className="text-brand-cyan text-sm font-medium mt-1">{t('upload.dropZone.browse')}</p>
        </div>
        <p className="text-brand-muted text-xs text-center">
          {isVideo ? t('upload.dropZone.hintVideo') : t('upload.dropZone.hint')}
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple
        className="hidden"
        onChange={handleInputChange}
      />
    </div>
  )
}
