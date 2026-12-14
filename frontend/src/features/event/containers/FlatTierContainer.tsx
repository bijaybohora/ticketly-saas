import { useSeats } from '@/api/hooks.ts'
import type { EventDetail, Seat, Section } from '@/api/types.ts'
import { getAvailabilityLevel } from '@/domain/availability.ts'
import { useSelection } from '@/state/selection.ts'
import { FlatTierCard } from '../components/flat/FlatTierCard.tsx'
import { usePruneTakenSeats } from '../hooks/usePruneTakenSeats.ts'

interface Props {
  event: EventDetail
  section: Section
  selectedIds: Set<string>
  onToggle: (seat: Seat, section: Section) => void
}

/** Loads the seats of one tier (FLAT layout) and drops selected seats that someone else just took. */
export function FlatTierContainer({ event, section, selectedIds, onToggle }: Props) {
  const { data, isLoading, isError, error, refetch } = useSeats(event.id, section.id)
  const tier = event.tiers.find((t) => t.id === section.tierId)!
  const level = getAvailabilityLevel(section.seatsAvailable, section.seatsTotal)
  const percentAvailable = section.seatsTotal ? Math.max((section.seatsAvailable / section.seatsTotal) * 100, section.seatsAvailable ? 2 : 0) : 0
  const selection = useSelection(event.id)
  usePruneTakenSeats(data?.seats, selection.seats, selection.remove)

  return (
    <FlatTierCard
      section={section}
      tier={tier}
      level={level}
      percentAvailable={percentAvailable}
      seats={data?.seats}
      loading={isLoading}
      failed={isError && !data}
      error={error}
      selectedIds={selectedIds}
      onRetry={() => refetch()}
      onToggleSeat={(seat) => onToggle(seat, section)}
    />
  )
}
