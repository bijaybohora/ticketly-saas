import { useEvents } from '@/api/hooks.ts'
import { QueryError } from '@/components/feedback/QueryError.tsx'
import { StateMessage } from '@/components/feedback/StateMessage.tsx'
import { EventsGrid } from '../components/EventsGrid.tsx'
import { EventsGridSkeleton } from '../components/EventsGridSkeleton.tsx'

/** Loads upcoming events and picks the right state: error, loading, empty, or the grid. */
export function EventsContainer() {
  const { data, isLoading, isError, error, refetch } = useEvents()
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
      {isError && !data ? (
        <QueryError error={error} title="We could not load events" onRetry={() => refetch()} />
      ) : isLoading ? (
        <EventsGridSkeleton />
      ) : !data?.length ? (
        <StateMessage icon="calendar" title="No events yet" body="There is nothing on sale right now. Check back soon." actionLabel="Refresh" onAction={() => refetch()} />
      ) : (
        <EventsGrid events={data} />
      )}
    </section>
  )
}
