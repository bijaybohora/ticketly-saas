import { useMemo, useSyncExternalStore } from 'react'
import { useCurrentUser } from '../api/session.ts'

/** A seat the user ticked on the map but has not held yet. Carries what the summary needs. */
export interface SelectedSeat {
  id: string
  label: string
  sectionId: string
  sectionName: string
  tierId: string
  tierName: string
  priceCents: number
}

/**
 * Tiny external store for the current selection, scoped to (user, event). Lives outside React
 * so the map, the summary, and the demo tools all see the same seats, and selection survives
 * switching between the venue overview and a section view.
 */
interface State {
  key: string
  seats: SelectedSeat[]
}

let state: State = { key: '', seats: [] }
const listeners = new Set<() => void>()
const EMPTY: SelectedSeat[] = []

const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const keyOf = (userId: string, eventId: string) => `${userId}:${eventId}`
const current = (key: string) => (state.key === key ? state.seats : EMPTY)

export const getSelectedSeats = (): SelectedSeat[] => state.seats

export function useSelection(eventId: string) {
  const user = useCurrentUser()
  const key = keyOf(user.id, eventId)
  const snapshot = useSyncExternalStore(subscribe, () => state)
  const seats = snapshot.key === key ? snapshot.seats : EMPTY

  const actions = useMemo(
    () => ({
      toggle(seat: SelectedSeat) {
        const cur = current(key)
        state = { key, seats: cur.some((s) => s.id === seat.id) ? cur.filter((s) => s.id !== seat.id) : [...cur, seat] }
        emit()
      },
      remove(ids: string[]) {
        const cur = current(key)
        if (!cur.some((s) => ids.includes(s.id))) return
        state = { key, seats: cur.filter((s) => !ids.includes(s.id)) }
        emit()
      },
      clear() {
        state = { key, seats: [] }
        emit()
      },
    }),
    [key],
  )

  const ids = useMemo(() => new Set(seats.map((s) => s.id)), [seats])
  const totalCents = useMemo(() => seats.reduce((a, s) => a + s.priceCents, 0), [seats])
  return { seats, ids, totalCents, ...actions }
}

/** What `useSelection(eventId)` returns: the seats plus the actions that change them. */
export type SeatSelection = ReturnType<typeof useSelection>
