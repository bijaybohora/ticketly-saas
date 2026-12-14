import { useNavigate } from 'react-router-dom'
import { isApiError } from '@/api/errors.ts'
import { useCreateHold } from '@/api/hooks.ts'
import { useToast } from '@/components/feedback'
import type { SeatSelection } from '@/state/selection.ts'

/** Holds the selected seats, then moves on to checkout. Handles seats that were taken meanwhile. */
export function useHoldSeats(eventId: string, selection: SeatSelection) {
  const navigate = useNavigate()
  const toast = useToast()
  const createHold = useCreateHold(eventId)

  const holdSeats = () => {
    createHold.mutate(
      { seatIds: selection.seats.map((s) => s.id) },
      {
        onSuccess: () => {
          selection.clear()
          navigate(`/events/${eventId}/checkout`)
        },
        onError: (err) => {
          if (isApiError(err) && err.code === 'SEATS_UNAVAILABLE') {
            const gone = err.details?.unavailableSeatIds ?? []
            selection.remove(gone)
            toast({ kind: 'error', title: 'Someone got there first', body: `${gone.length || 'Some'} of your seats ${gone.length === 1 ? 'was' : 'were'} just taken. Nothing was reserved, pick other seats.`, durationMs: 7000 })
          } else if (isApiError(err) && err.code === 'HOLD_EXISTS') {
            navigate(`/events/${eventId}/checkout`)
          } else {
            toast({ kind: 'error', title: 'Could not hold your seats', body: 'Please try again.' })
          }
        },
      },
    )
  }

  return { holdSeats, holding: createHold.isPending }
}
