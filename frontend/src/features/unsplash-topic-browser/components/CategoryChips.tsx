import { cn } from '@/shared/lib/utils'
import type { UnsplashTopic } from '../api/unsplashTopicApi'

interface CategoryChipsProps {
  topics: UnsplashTopic[]
  selectedTopicId: string | null
  onSelect: (topicId: string) => void
  isLoading?: boolean
}

export function CategoryChips({ topics, selectedTopicId, onSelect, isLoading }: CategoryChipsProps) {
  if (isLoading) {
    return (
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none" dir="auto">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-8 w-24 rounded-full bg-white/10 animate-pulse flex-shrink-0" />
        ))}
      </div>
    )
  }

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none" dir="auto">
      {topics.map((topic) => (
        <button
          key={topic.id}
          type="button"
          onClick={() => onSelect(topic.id)}
          className={cn(
            'flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap',
            selectedTopicId === topic.id
              ? 'bg-brand-cyan text-brand-bg'
              : 'bg-white/10 text-brand-muted hover:bg-white/20 hover:text-white',
          )}
        >
          {topic.title}
        </button>
      ))}
    </div>
  )
}
