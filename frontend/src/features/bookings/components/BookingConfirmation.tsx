import { PageSubtitle, PageTitle } from '@/components/ui/PageHeading.tsx'
import { ConfirmationCheck } from './ConfirmationCheck.tsx'

/** Celebration header shown right after paying. */
export function BookingConfirmation() {
  return (
    <div className="flex flex-col items-center text-center">
      <ConfirmationCheck />
      <PageTitle className="mt-6">You are going!</PageTitle>
      <PageSubtitle className="mt-2">Payment received. Your seats are confirmed.</PageSubtitle>
    </div>
  )
}
