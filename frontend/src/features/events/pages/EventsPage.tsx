import { EventsContainer } from '../containers/EventsContainer.tsx'
import { EventsHero } from '../components/EventsHero.tsx'

/** `/` : upcoming events. */
export function EventsPage() {
  return (
    <>
      <EventsHero />
      <EventsContainer />
    </>
  )
}
