import { AnimatePresence, motion } from 'motion/react'
import type { EventDetail, Seat, Section } from '@/api/types.ts'
import { VenueMap } from '../components/map/VenueMap.tsx'
import { FlatTierContainer } from './FlatTierContainer.tsx'
import { SectionViewContainer } from './SectionViewContainer.tsx'

interface Props {
  event: EventDetail
  /** The section open in the URL, or null while the venue map is showing. */
  section: Section | null
  selectedIds: Set<string>
  selectedBySection: Map<string, number>
  onToggleSeat: (seat: Seat, section: Section) => void
  onOpenSection: (sectionId: string | null) => void
}

/** Chooses what to show for seating: tier grids (FLAT), a section's seats, or the venue map. */
export function SeatingContainer({ event, section, selectedIds, selectedBySection, onToggleSeat, onOpenSection }: Props) {
  if (event.layout === 'FLAT') {
    return (
      <div className="space-y-5">
        {event.sections.map((s) => (
          <FlatTierContainer key={s.id} event={event} section={s} selectedIds={selectedIds} onToggle={onToggleSeat} />
        ))}
      </div>
    )
  }
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={section?.id ? 'section' : 'overview'} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.2 }}>
        {section ? (
          <SectionViewContainer event={event} section={section} selectedIds={selectedIds} onToggle={onToggleSeat} onBack={() => onOpenSection(null)} onOpenSection={onOpenSection} />
        ) : (
          <VenueMap event={event} selectedBySection={selectedBySection} onOpenSection={onOpenSection} />
        )}
      </motion.div>
    </AnimatePresence>
  )
}
