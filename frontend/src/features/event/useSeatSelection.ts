import { useEffect } from 'react'
import { useToast } from '../../components/ui/Toast.tsx'
import type { Seat } from '../../api/types.ts'
import type { SelectedSeat } from '../../state/selection.ts'

/**
 * If a seat the user ticked gets taken by someone else (seen on the next poll), drop it from the
 * selection and tell them. Mirrors what the server would reject at hold time.
 */
export function usePruneTakenSeats(seats: Seat[] | undefined, selected: SelectedSeat[], remove: (ids: string[]) => void) {
  const toast = useToast()
  useEffect(() => {
    if (!seats) return
    const taken = seats.filter((s) => (s.status === 'HELD_BY_OTHER' || s.status === 'BOOKED') && selected.some((x) => x.id === s.id))
    if (!taken.length) return
    remove(taken.map((s) => s.id))
    toast({
      kind: 'error',
      title: taken.length === 1 ? `${taken[0].label} was just taken` : `${taken.length} seats were just taken`,
      body: 'Someone else reserved them a moment ago. Pick another seat.',
      durationMs: 6000,
    })
  }, [seats, selected, remove, toast])
}
