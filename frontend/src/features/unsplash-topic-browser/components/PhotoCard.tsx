import { Download } from 'lucide-react'
import type { UnsplashPhoto } from '../api/unsplashTopicApi'

interface PhotoCardProps {
  photo: UnsplashPhoto
  onClick: (photo: UnsplashPhoto) => void
}

export function PhotoCard({ photo, onClick }: PhotoCardProps) {
  return (
    <button
      type="button"
      className="group bg-brand-card rounded-xl overflow-hidden text-start hover:ring-2 hover:ring-brand-cyan/50 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
      onClick={() => onClick(photo)}
    >
      <div className="aspect-[3/2] overflow-hidden bg-white/5">
        <img
          src={photo.urls.thumb}
          alt={photo.description ?? `Photo by ${photo.photographer.name}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
      </div>
      <div className="p-3">
        {/* Photographer name — required by Unsplash ToS (FR-013) */}
        <p className="text-white text-xs font-medium truncate">{photo.photographer.name}</p>
        <div className="flex items-center gap-1 mt-1">
          <Download className="w-3 h-3 text-brand-muted flex-shrink-0" />
          <span className="text-brand-muted text-xs">{photo.downloads.toLocaleString()}</span>
        </div>
      </div>
    </button>
  )
}
