import { useBookings } from '@/api/hooks.ts'
import { QueryError } from '@/components/feedback/QueryError.tsx'
import { BookingsEmpty } from '../components/BookingsEmpty.tsx'
import { BookingsList } from '../components/BookingsList.tsx'
import { BookingsListSkeleton } from '../components/BookingsListSkeleton.tsx'

/** Loads the current user's bookings and picks the right state. */
export function BookingsContainer() {
  const { data, isLoading, isError, error, refetch } = useBookings()
  if (isError && !data) return <QueryError error={error} title="Could not load bookings" onRetry={() => refetch()} />
  if (isLoading) return <BookingsListSkeleton />
  if (!data?.length) return <BookingsEmpty />
  return <BookingsList bookings={data} />
}
