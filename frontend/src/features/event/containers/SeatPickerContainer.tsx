import { useSearchParams } from 'react-router-dom'
import { useReleaseHold } from '@/api/hooks.ts'
import type { EventDetail, Hold } from '@/api/types.ts'
import { useSelection } from '@/state/selection.ts'
import { SeatPickerView } from '../components/SeatPickerView.tsx'
import { useHoldSeats } from '../hooks/useHoldSeats.ts'
import { useSelectedCountBySection } from '../hooks/useSelectedCountBySection.ts'
import { useToggleSeat } from '../hooks/useToggleSeat.ts'
import { OrderSummaryContainer } from './OrderSummaryContainer.tsx'
import { SeatingContainer } from './SeatingContainer.tsx'

interface Props {
  event: EventDetail
  hold: Hold | null | undefined
  holdLoading: boolean
}

/** Owns the selection and hold actions for an event, and the `?section=` URL state. */
export function SeatPickerContainer({ event, hold, holdLoading }: Props) {
  const [params, setParams] = useSearchParams()
  const selection = useSelection(event.id)
  const releaseHold = useReleaseHold(event.id)
  const { holdSeats, holding } = useHoldSeats(event.id, selection)
  const toggleSeat = useToggleSeat(event, hold, selection)
  const selectedBySection = useSelectedCountBySection(selection.seats)

  const sectionId = params.get('section')
  const section = event.sections.find((s) => s.id === sectionId) ?? null
  const openSection = (id: string | null) => setParams(id ? { section: id } : {}, { replace: false })

  return (
    <SeatPickerView
      event={event}
      seating={<SeatingContainer event={event} section={section} selectedIds={selection.ids} selectedBySection={selectedBySection} onToggleSeat={toggleSeat} onOpenSection={openSection} />}
      summary={
        <OrderSummaryContainer
          event={event}
          seats={selection.seats}
          totalCents={selection.totalCents}
          hold={hold}
          holdLoading={holdLoading}
          holding={holding}
          releasing={releaseHold.isPending}
          onHold={holdSeats}
          onClear={selection.clear}
          onRelease={() => releaseHold.mutate()}
        />
      }
    />
  )
}
