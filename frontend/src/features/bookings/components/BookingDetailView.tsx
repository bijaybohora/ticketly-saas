import { Link } from 'react-router-dom'
import type { Booking } from '@/api/types.ts'
import { PageContainer } from '@/components/ui/PageContainer.tsx'
import { BookingConfirmation } from './BookingConfirmation.tsx'
import { BookingDetailHeading } from './BookingDetailHeading.tsx'
import { BookingTicket } from './BookingTicket.tsx'

/** A booking page: confirmation or back-link header, the ticket, and a link onward. */
export function BookingDetailView({ booking, justBooked }: { booking: Booking; justBooked: boolean }) {
  return (
    <PageContainer width="2xl" className="px-4 pb-20 pt-10 sm:px-6">
      {justBooked ? <BookingConfirmation /> : <BookingDetailHeading />}
      <BookingTicket booking={booking} delay={justBooked ? 0.35 : 0} />
      <div className="mt-8 text-center">
        <Link to="/" className="text-[15px] text-link hover:underline">
          Browse more events
        </Link>
      </div>
    </PageContainer>
  )
}
