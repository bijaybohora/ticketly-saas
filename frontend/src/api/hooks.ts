/**
 * TanStack Query hooks: the only way components talk to the API.
 *
 * Polling replaces websockets for now (see the polling table in PROJECT_CONTEXT.md):
 *   events list 15s, venue map counts 5s, open section seats 4s.
 * Seat status and holds depend on who is asking, so those query keys include the current user.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client.ts'
import { useCurrentUser } from './session.ts'
import type { CreateEventRequest, CreateHoldRequest, PayRequest } from './types.ts'

export const POLL_MS = { events: 15_000, event: 5_000, seats: 4_000 } as const

export const queryKeys = {
  events: ['events'] as const,
  event: (eventId: string) => ['event', eventId] as const,
  seats: (userId: string, eventId: string, sectionId: string) => ['seats', userId, eventId, sectionId] as const,
  hold: (userId: string, eventId: string) => ['hold', userId, eventId] as const,
  bookings: (userId: string) => ['bookings', userId] as const,
  booking: (userId: string, bookingId: string) => ['booking', userId, bookingId] as const,
}

export function useEvents() {
  return useQuery({ queryKey: queryKeys.events, queryFn: () => api.listEvents(), refetchInterval: POLL_MS.events })
}

export function useEvent(eventId: string) {
  return useQuery({
    queryKey: queryKeys.event(eventId),
    queryFn: () => api.getEvent(eventId),
    refetchInterval: POLL_MS.event,
  })
}

/** Seats of one section. Pass null to skip (venue overview is showing). Keeps old seats while switching sections. */
export function useSeats(eventId: string, sectionId: string | null) {
  const user = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.seats(user.id, eventId, sectionId ?? ''),
    queryFn: () => api.getSeats(eventId, sectionId!),
    enabled: sectionId !== null,
    refetchInterval: POLL_MS.seats,
    placeholderData: keepPreviousData,
  })
}

/** The caller's active hold for an event, or null. Expiry is shown with a client countdown, not polling. */
export function useHold(eventId: string) {
  const user = useCurrentUser()
  return useQuery({ queryKey: queryKeys.hold(user.id, eventId), queryFn: () => api.getHold(eventId) })
}

/** Refresh everything a seat change can affect. */
export function useRefreshEvent() {
  const qc = useQueryClient()
  return (eventId: string) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['seats'], predicate: (q) => q.queryKey[2] === eventId }),
      qc.invalidateQueries({ queryKey: queryKeys.event(eventId) }),
      qc.invalidateQueries({ queryKey: queryKeys.events }),
    ])
}

/** Call when the hold timer hits zero: the seats are free again, so drop the hold and refetch the map. */
export function useOnHoldExpired(eventId: string) {
  const qc = useQueryClient()
  const user = useCurrentUser()
  const refresh = useRefreshEvent()
  return () => {
    qc.setQueryData(queryKeys.hold(user.id, eventId), null)
    void refresh(eventId)
  }
}

export function useCreateHold(eventId: string) {
  const qc = useQueryClient()
  const user = useCurrentUser()
  const refresh = useRefreshEvent()
  return useMutation({
    mutationFn: (req: CreateHoldRequest) => api.createHold(eventId, req),
    onSuccess: (hold) => qc.setQueryData(queryKeys.hold(user.id, eventId), hold),
    // On SEATS_UNAVAILABLE the map must show who won, so refetch either way.
    onSettled: () => refresh(eventId),
  })
}

export function useReleaseHold(eventId: string) {
  const qc = useQueryClient()
  const user = useCurrentUser()
  const refresh = useRefreshEvent()
  return useMutation({
    mutationFn: () => api.releaseHold(eventId),
    onSuccess: () => qc.setQueryData(queryKeys.hold(user.id, eventId), null),
    onSettled: () => refresh(eventId),
  })
}

/** Pay for the active hold. Callers create the idempotency key once per checkout (see newIdempotencyKey). */
export function usePayHold(eventId: string) {
  const qc = useQueryClient()
  const user = useCurrentUser()
  const refresh = useRefreshEvent()
  return useMutation({
    mutationFn: (req: PayRequest) => api.payHold(eventId, req),
    // Success books the seats; failure or expiry releases them. Either way the hold is gone.
    // Only mark it stale (not null) so the checkout page does not flash "no seats" before navigating away.
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.hold(user.id, eventId) })
      void qc.invalidateQueries({ queryKey: queryKeys.bookings(user.id) })
      void refresh(eventId)
    },
  })
}

export function useBookings() {
  const user = useCurrentUser()
  return useQuery({ queryKey: queryKeys.bookings(user.id), queryFn: () => api.listBookings() })
}

export function useBooking(bookingId: string) {
  const user = useCurrentUser()
  return useQuery({ queryKey: queryKeys.booking(user.id, bookingId), queryFn: () => api.getBooking(bookingId) })
}

/** Admin (demo, no auth): create an event, then refresh the events list so it shows up on the home page. */
export function useCreateEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (req: CreateEventRequest) => api.createEvent(req),
    onSuccess: (event) => {
      qc.setQueryData(queryKeys.event(event.id), event)
      return qc.invalidateQueries({ queryKey: queryKeys.events })
    },
  })
}

export const newIdempotencyKey = () => crypto.randomUUID()
