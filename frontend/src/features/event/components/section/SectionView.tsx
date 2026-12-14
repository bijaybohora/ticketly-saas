import type { EventDetail, Seat, Section } from '@/api/types.ts'
import { QueryError } from '@/components/feedback/QueryError.tsx'
import { BackLink } from '@/components/ui/BackLink.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { getAvailabilityLevel } from '@/domain/availability.ts'
import { focalPoint } from '@/domain/venue'
import { NoSeatsNote } from '../seats/NoSeatsNote.tsx'
import { SeatLegend } from '../seats/SeatLegend.tsx'
import { SeatRows } from '../seats/SeatRows.tsx'
import { SeatRowsSkeleton } from '../seats/SeatRowsSkeleton.tsx'
import { FocalPointBanner } from './FocalPointBanner.tsx'
import { SectionHeader } from './SectionHeader.tsx'
import { SectionTabs } from './SectionTabs.tsx'

interface Props {
  event: EventDetail
  section: Section
  /** Seats of this section; undefined until they load. */
  seats: Seat[] | undefined
  loading: boolean
  /** The seat request failed and there is nothing to show. */
  failed: boolean
  error: unknown
  selectedIds: Set<string>
  onRetry: () => void
  onToggleSeat: (seat: Seat) => void
  onBack: () => void
  onOpenSection: (sectionId: string) => void
}

/** Seats of one section, with a switcher to jump to another section without going back to the map. */
export function SectionView({ event, section, seats, loading, failed, error, selectedIds, onRetry, onToggleSeat, onBack, onOpenSection }: Props) {
  const tier = event.tiers.find((t) => t.id === section.tierId)!
  const level = getAvailabilityLevel(section.seatsAvailable, section.seatsTotal)

  return (
    <Card className="p-5 sm:p-8">
      <BackLink onClick={onBack} className="mb-4">
        Venue map
      </BackLink>
      <SectionHeader section={section} tier={tier} level={level} />
      <SectionTabs sections={event.sections} activeId={section.id} onSelect={onOpenSection} />
      <FocalPointBanner label={focalPoint(event.category)} />

      {level === 'sold' && <p className="mt-5 rounded-2xl bg-bad-soft px-4 py-3 text-center text-sm font-medium text-bad-ink">This section is sold out. Try another section above.</p>}

      <div className="mt-7 overflow-x-auto pb-1">
        {failed ? (
          <QueryError compact error={error} title="Could not load seats" onRetry={onRetry} />
        ) : seats && !seats.length ? (
          <NoSeatsNote>No seats in this section.</NoSeatsNote>
        ) : loading || !seats ? (
          <SeatRowsSkeleton rows={section.rows ?? 3} seatsPerRow={section.seatsPerRow ?? 8} />
        ) : (
          <SeatRows key={section.id} seatsPerRow={section.seatsPerRow ?? 1} seats={seats} selectedIds={selectedIds} onToggle={onToggleSeat} />
        )}
      </div>

      <div className="mt-7 border-t border-hairline pt-4">
        <SeatLegend />
      </div>
    </Card>
  )
}
