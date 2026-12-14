import { BackLink } from '@/components/ui/BackLink.tsx'
import { PageTitle } from '@/components/ui/PageHeading.tsx'

/** Back link and title for a booking opened from the list. */
export function BookingDetailHeading() {
  return (
    <>
      <BackLink to="/bookings">Bookings</BackLink>
      <PageTitle size="md" className="mt-4">
        Booking details
      </PageTitle>
    </>
  )
}
