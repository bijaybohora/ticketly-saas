import { BackLink } from '@/components/ui/BackLink.tsx'
import { Eyebrow } from '@/components/ui/Eyebrow.tsx'
import { PageContainer } from '@/components/ui/PageContainer.tsx'
import { PageSubtitle, PageTitle } from '@/components/ui/PageHeading.tsx'
import { CreateEventContainer } from '../containers/CreateEventContainer.tsx'

/** `/admin/events/new` : create an event with its tiers, sections and seats. Demo only, no login. */
export function CreateEventPage() {
  return (
    <PageContainer width="3xl" className="px-4 pb-20 pt-8 sm:px-6">
      <BackLink to="/">All events</BackLink>
      <Eyebrow className="mt-4">Admin</Eyebrow>
      <PageTitle size="md" className="mt-1">
        Create event
      </PageTitle>
      <PageSubtitle className="mt-1">Describe the event and its seating. Seats and the venue map are generated for you.</PageSubtitle>
      <div className="mt-8">
        <CreateEventContainer />
      </div>
    </PageContainer>
  )
}
