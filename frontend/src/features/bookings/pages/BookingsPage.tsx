import { PageContainer } from '@/components/ui/PageContainer.tsx'
import { PageSubtitle, PageTitle } from '@/components/ui/PageHeading.tsx'
import { BookingsContainer } from '../containers/BookingsContainer.tsx'

/** `/bookings` : the current user's confirmed bookings. */
export function BookingsPage() {
  return (
    <PageContainer width="3xl" className="px-4 pb-20 pt-10 sm:px-6">
      <PageTitle>Your bookings</PageTitle>
      <PageSubtitle className="mt-1">Tickets you have bought as this user.</PageSubtitle>
      <div className="mt-8">
        <BookingsContainer />
      </div>
    </PageContainer>
  )
}
