import { useLocation, useParams } from 'react-router-dom'
import { BookingDetailContainer } from '../containers/BookingDetailContainer.tsx'

/** `/bookings/:bookingId` : one booking. Shows a confirmation header right after paying. */
export function BookingDetailPage() {
  const { bookingId = '' } = useParams()
  const justBooked = (useLocation().state as { justBooked?: boolean } | null)?.justBooked ?? false
  return <BookingDetailContainer bookingId={bookingId} justBooked={justBooked} />
}
