import type { Booking } from '@/api/types.ts'
import { BookingListItem } from './BookingListItem.tsx'

export function BookingsList({ bookings }: { bookings: Booking[] }) {
  return (
    <ul className="space-y-4">
      {bookings.map((b, i) => (
        <BookingListItem key={b.id} booking={b} index={i} />
      ))}
    </ul>
  )
}
