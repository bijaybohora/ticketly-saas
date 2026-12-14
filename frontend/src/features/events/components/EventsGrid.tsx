import type { EventSummary } from '@/api/types.ts'
import { EventCard } from './EventCard.tsx'

/** Responsive grid of event tiles. */
export function EventsGrid({ events }: { events: EventSummary[] }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e, i) => (
        <EventCard key={e.id} event={e} index={i} />
      ))}
    </div>
  )
}
