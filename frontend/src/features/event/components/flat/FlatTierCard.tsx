import type { Seat, Section, Tier } from '@/api/types.ts'
import { QueryError } from '@/components/feedback/QueryError.tsx'
import { LevelBadge } from '@/components/domain/LevelBadge.tsx'
import { PriceTag } from '@/components/domain/PriceTag.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { ProgressBar } from '@/components/ui/ProgressBar.tsx'
import { LEVEL_COLORS, type AvailabilityLevel } from '@/domain/availability.ts'
import { NoSeatsNote } from '../seats/NoSeatsNote.tsx'
import { SeatButton } from '../seats/SeatButton.tsx'
import { SeatGrid } from '../seats/SeatGrid.tsx'
import { SeatGridSkeleton } from '../seats/SeatGridSkeleton.tsx'

interface Props {
  section: Section
  tier: Tier
  level: AvailabilityLevel
  /** Share of seats still available, 0-100. */
  percentAvailable: number
  /** Seats of this tier; undefined until they load. */
  seats: Seat[] | undefined
  loading: boolean
  /** The seat request failed and there is nothing to show. */
  failed: boolean
  error: unknown
  selectedIds: Set<string>
  onRetry: () => void
  onToggleSeat: (seat: Seat) => void
}

/** FLAT layout: one card per tier with a plain grid of seats. */
export function FlatTierCard({ section, tier, level, percentAvailable, seats, loading, failed, error, selectedIds, onRetry, onToggleSeat }: Props) {
  return (
    <Card as="section" className="p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex flex-wrap items-center gap-2 text-[22px] font-semibold tracking-tight">
            {tier.name} <LevelBadge level={level} />
          </h3>
          <p className="mt-1 text-[15px] text-ink-2">
            {section.seatsAvailable} of {section.seatsTotal} available
          </p>
        </div>
        <PriceTag cents={tier.priceCents} caption="per seat" className="text-right" />
      </div>
      <div className="mt-4">
        <ProgressBar percent={percentAvailable} color={LEVEL_COLORS[level].stroke} />
      </div>
      {failed ? (
        <QueryError compact error={error} title="Could not load seats" onRetry={onRetry} />
      ) : seats && !seats.length ? (
        <NoSeatsNote className="mt-6">No seats in this tier.</NoSeatsNote>
      ) : (
        <SeatGrid busy={loading}>
          {loading || !seats ? (
            <SeatGridSkeleton count={Math.min(section.seatsTotal || 12, 24)} />
          ) : (
            seats.map((s) => <SeatButton key={s.id} seat={s} selected={selectedIds.has(s.id)} onToggle={onToggleSeat} />)
          )}
        </SeatGrid>
      )}
    </Card>
  )
}
