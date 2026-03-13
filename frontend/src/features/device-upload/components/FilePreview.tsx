import { useEffect, useState } from 'react'
import { FileImage } from 'lucide-react'

interface FilePreviewProps {
  file: File
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function FilePreview({ file }: FilePreviewProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const isHeic = file.type === 'image/heic'

  useEffect(() => {
    if (isHeic) return
    const url = URL.createObjectURL(file)
    setObjectUrl(url)
    return () => {
      URL.revokeObjectURL(url)
    }
  }, [file, isHeic])

  return (
    <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-brand-card border border-white/10">
      <div className="w-full aspect-video rounded-lg overflow-hidden bg-black/30 flex items-center justify-center">
        {isHeic ? (
          <div className="flex flex-col items-center gap-2 text-brand-muted">
            <FileImage className="w-12 h-12" />
            <span className="text-xs">HEIC Preview</span>
          </div>
        ) : objectUrl ? (
          <img
            src={objectUrl}
            alt={file.name}
            className="w-full h-full object-contain"
          />
        ) : null}
      </div>
      <div className="text-center w-full overflow-hidden">
        <p className="text-white text-sm font-medium truncate">{file.name}</p>
        <p className="text-brand-muted text-xs">{formatSize(file.size)}</p>
      </div>
    </div>
  )
}
