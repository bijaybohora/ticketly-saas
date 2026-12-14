import { useParams } from 'react-router-dom'
import { EventContainer } from '../containers/EventContainer.tsx'

/** `/events/:eventId` : pick seats, then hold them. `?section=` opens one section of the venue map. */
export function EventPage() {
  const { eventId = '' } = useParams()
  return <EventContainer eventId={eventId} />
}
