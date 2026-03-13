export function SkeletonCard() {
  return (
    <div className="bg-brand-card rounded-xl overflow-hidden animate-pulse">
      <div className="aspect-[3/2] bg-white/10" />
      <div className="p-3 space-y-2">
        <div className="h-3 bg-white/10 rounded w-3/4" />
        <div className="h-3 bg-white/10 rounded w-1/2" />
      </div>
    </div>
  )
}
