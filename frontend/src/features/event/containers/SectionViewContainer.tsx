import { useSeats } from '@/api/hooks.ts'
import type { EventDetail, Seat, Section } from '@/api/types.ts'
import { useSelection } from '@/state/selection.ts'
import { SectionView } from '../components/section/SectionView.tsx'
import { usePruneTakenSeats } from '../hooks/usePruneTakenSeats.ts'

interface Props {
  event: EventDetail
  section: Section
  selectedIds: Set<string>
  onToggle: (seat: Seat, section: Section) => void
  onBack: () => void
  onOpenSection: (sectionId: string) => void
}

/** Loads the seats of one section and drops selected seats that someone else just took. */
export function SectionViewContainer({ event, section, selectedIds, onToggle, onBack, onOpenSection }: Props) {
  const { data, isLoading, isError, error, refetch } = useSeats(event.id, section.id)
  // While switching sections the previous section's seats linger; ignore them.
  const seats = data?.sectionId === section.id ? data.seats : undefined

  const selection = useSelection(event.id)
  usePruneTakenSeats(seats, selection.seats, selection.remove)

  return (
    <SectionView
      event={event}
      section={section}
      seats={seats}
      loading={isLoading}
      failed={isError && !seats}
      error={error}
      selectedIds={selectedIds}
      onRetry={() => refetch()}
      onToggleSeat={(seat) => onToggle(seat, section)}
      onBack={onBack}
      onOpenSection={onOpenSection}
    />
  )
}
