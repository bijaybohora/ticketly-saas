import { useMemo } from 'react'
import type { EventDetail, Hold } from '@/api/types.ts'
import type { SelectedSeat } from '@/state/selection.ts'
import { OrderSummary } from '../components/summary/OrderSummary.tsx'
import { SelectionPanel } from '../components/summary/SelectionPanel.tsx'
import { SummarySkeleton } from '../components/summary/SummarySkeleton.tsx'
import { groupSelectedSeats } from '../utils/groupSelectedSeats.ts'
import { ActiveHoldContainer } from './ActiveHoldContainer.tsx'

interface Props {
  event: EventDetail
  seats: SelectedSeat[]
  totalCents: number
  hold: Hold | null | undefined
  holdLoading: boolean
  holding: boolean
  releasing: boolean
  onHold: () => void
  onClear: () => void
  onRelease: () => void
}

/** Decides what the summary shows (loading, held seats, or the current selection) and its totals. */
export function OrderSummaryContainer({ event, seats, totalCents, hold, holdLoading, holding, releasing, onHold, onClear, onRelease }: Props) {
  const groups = useMemo(() => groupSelectedSeats(event.tiers, seats), [event.tiers, seats])

  const panel =
    holdLoading && !seats.length ? (
      <SummarySkeleton />
    ) : hold ? (
      <ActiveHoldContainer eventId={event.id} hold={hold} releasing={releasing} onRelease={onRelease} />
    ) : (
      <SelectionPanel groups={groups} totalCents={totalCents} holding={holding} onHold={onHold} onClear={onClear} />
    )

  return (
    <OrderSummary seatCount={hold ? hold.items.length : seats.length} totalCents={hold ? hold.totalCents : totalCents} checkoutHref={hold ? `/events/${event.id}/checkout` : undefined} holding={holding} onHold={onHold}>
      {panel}
    </OrderSummary>
  )
}
