import { useNavigate } from 'react-router-dom'
import { isApiError } from '@/api/errors.ts'
import { useEvent, useHold } from '@/api/hooks.ts'
import { QueryError } from '@/components/feedback/QueryError.tsx'
import { StateMessage } from '@/components/feedback/StateMessage.tsx'
import { EventPageSkeleton } from '../components/EventPageSkeleton.tsx'
import { SeatPickerContainer } from './SeatPickerContainer.tsx'

/** Loads an event and the user's hold side by side, then picks the right state. */
export function EventContainer({ eventId }: { eventId: string }) {
  const navigate = useNavigate()
  const { data: event, isLoading, isError, error, refetch } = useEvent(eventId)
  // Fetched here (not in the picker) so it loads in parallel with the event.
  const { data: hold, isLoading: holdLoading } = useHold(eventId)

  if (isError && !event && isApiError(error) && error.code === 'EVENT_NOT_FOUND') {
    return <StateMessage icon="ticket" title="Event not found" body="It may have ended or the link is wrong." actionLabel="Browse events" onAction={() => navigate('/')} />
  }
  if (isError && !event) return <QueryError error={error} title="Could not load this event" onRetry={() => refetch()} />
  if (isLoading || !event) return <EventPageSkeleton />
  if (!event.sections.length) {
    return <StateMessage icon="ticket" title="Seating is not available yet" body="This event has no seats on sale at the moment." actionLabel="Browse events" onAction={() => navigate('/')} />
  }
  return <SeatPickerContainer event={event} hold={hold} holdLoading={holdLoading} />
}
