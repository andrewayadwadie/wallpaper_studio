import { memo, useState, type MouseEvent } from 'react'
import { Check, ImageOff, Star } from 'lucide-react'
import { useMediaSelectionStore } from '../store/useMediaSelectionStore'
import type { MediaItem } from '../api/media.schemas'

interface MediaGridItemProps {
  item: MediaItem
  itemKey: string
  onActivate: (itemKey: string, shiftKey: boolean) => void
  onPreview: (item: MediaItem) => void
  selectionActive: boolean
  selectLabel: string
}

/**
 * Memoised so a selection change re-renders only the tiles whose bit flipped.
 * Each tile subscribes to its own bit via a store selector rather than
 * receiving the whole selection as a prop — that is what keeps a 1,000-tile
 * grid at the 100 ms budget (spec FR-014, SC-003).
 */
function MediaGridItemComponent({
  item,
  itemKey,
  onActivate,
  onPreview,
  selectionActive,
  selectLabel,
}: MediaGridItemProps) {
  const isSelected = useMediaSelectionStore((s) => s.isSelected(itemKey))
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    // With a selection open, a plain click toggles instead of previewing
    // (spec FR-010).
    if (selectionActive || event.shiftKey) {
      onActivate(itemKey, event.shiftKey)
      return
    }
    onPreview(item)
  }

  const handleCheckbox = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    onActivate(itemKey, event.shiftKey)
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onActivate(itemKey, e.shiftKey)
        }
      }}
      className={`group relative aspect-[9/16] overflow-hidden rounded-lg border bg-brand-sidebar transition-colors ${
        isSelected ? 'border-brand-cyan ring-2 ring-brand-cyan/50' : 'border-white/10'
      }`}
    >
      {!loaded && !failed && (
        <div className="absolute inset-0 animate-pulse bg-white/5" aria-hidden="true" />
      )}

      {failed ? (
        <div className="absolute inset-0 flex items-center justify-center text-brand-muted">
          <ImageOff className="h-6 w-6" aria-hidden="true" />
        </div>
      ) : (
        <img
          src={item.thumbUrl || item.imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}

      {item.isTopRated && (
        <span className="absolute bottom-1.5 end-1.5 rounded bg-black/60 p-1 text-amber-300">
          <Star className="h-3 w-3 fill-current" aria-hidden="true" />
        </span>
      )}

      <button
        type="button"
        onClick={handleCheckbox}
        aria-label={selectLabel}
        aria-pressed={isSelected}
        className={`absolute top-1.5 start-1.5 flex h-5 w-5 items-center justify-center rounded border transition-opacity ${
          isSelected
            ? 'border-brand-cyan bg-brand-cyan text-brand-bg opacity-100'
            : 'border-white/40 bg-black/40 text-transparent opacity-100 md:opacity-0 md:group-hover:opacity-100'
        }`}
      >
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}

export const MediaGridItem = memo(MediaGridItemComponent)
