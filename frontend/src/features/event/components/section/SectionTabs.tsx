import type { Section } from '@/api/types.ts'
import { LEVEL_COLORS, getAvailabilityLevel } from '@/domain/availability.ts'
import { cn } from '@/lib/cn.ts'

interface Props {
  sections: Section[]
  activeId: string
  onSelect: (sectionId: string) => void
}

/** Pills to jump to another section without going back to the map. */
export function SectionTabs({ sections, activeId, onSelect }: Props) {
  return (
    <div className="-mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Sections">
      {sections.map((s) => {
        const level = getAvailabilityLevel(s.seatsAvailable, s.seatsTotal)
        const active = s.id === activeId
        return (
          <button
            key={s.id}
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(s.id)}
            className={cn('flex-none rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors', active ? 'bg-accent text-white' : LEVEL_COLORS[level].badge)}
          >
            {s.code} · {s.seatsAvailable || 'sold'}
          </button>
        )
      })}
    </div>
  )
}
