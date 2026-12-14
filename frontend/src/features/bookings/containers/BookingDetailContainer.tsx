import { useNavigate } from 'react-router-dom'
import { isApiError } from '@/api/errors.ts'
import { useBooking } from '@/api/hooks.ts'
import { QueryError } from '@/components/feedback/QueryError.tsx'
import { Skeleton } from '@/components/feedback/Skeleton.tsx'
import { StateMessage } from '@/components/feedback/StateMessage.tsx'
import { PageContainer } from '@/components/ui/PageContainer.tsx'
import { BookingDetailView } from '../components/BookingDetailView.tsx'

/** Loads one booking and picks the right state: loading, not found, error, or the ticket. */
export function BookingDetailContainer({ bookingId, justBooked }: { bookingId: string; justBooked: boolean }) {
  const navigate = useNavigate()
  const { data: booking, isLoading, isError, error, refetch } = useBooking(bookingId)

  if (isLoading) {
    return (
      <PageContainer width="2xl" className="px-4 py-10">
        <Skeleton className="h-80 rounded-[28px]" />
      </PageContainer>
    )
  }
  if (isError && !booking && isApiError(error) && error.code === 'BOOKING_NOT_FOUND') {
    return <StateMessage icon="ticket" title="Booking not found" body="It may belong to a different user. Try switching user in the header." actionLabel="All bookings" onAction={() => navigate('/bookings')} />
  }
  if (!booking) return <QueryError error={error} title="Could not load this booking" onRetry={() => refetch()} />

  return <BookingDetailView booking={booking} justBooked={justBooked} />
}
