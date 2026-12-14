import { BackLink } from '@/components/ui/BackLink.tsx'
import { PageContainer } from '@/components/ui/PageContainer.tsx'
import { PageSubtitle, PageTitle } from '@/components/ui/PageHeading.tsx'
import type { HoldGroup } from '../utils/groupHoldItems.ts'
import { OrderReview } from './OrderReview.tsx'
import { PaymentPanel } from './PaymentPanel.tsx'

interface Props {
  eventId: string
  eventName?: string
  venue?: string
  startsAt?: string
  groups: HoldGroup[]
  totalCents: number
  remainingMs: number
  paying: boolean
  releasing: boolean
  simulateFailure: boolean
  onSimulateFailureChange: (value: boolean) => void
  onPay: () => void
  onRelease: () => void
}

/** Checkout screen layout: order on the left, timer and payment on the right. */
export function CheckoutView({ eventId, eventName, venue, startsAt, groups, totalCents, remainingMs, paying, releasing, simulateFailure, onSimulateFailureChange, onPay, onRelease }: Props) {
  return (
    <PageContainer width="4xl" className="px-4 pb-20 pt-8 sm:px-6">
      <BackLink to={`/events/${eventId}`}>Back to seats</BackLink>
      <PageTitle className="mt-4">Checkout</PageTitle>
      <PageSubtitle className="mt-1">Complete your payment before the timer runs out.</PageSubtitle>

      <div className="mt-8 grid items-start gap-6 md:grid-cols-[1fr_300px]">
        <OrderReview eventName={eventName} venue={venue} startsAt={startsAt} groups={groups} totalCents={totalCents} />
        <PaymentPanel
          remainingMs={remainingMs}
          totalCents={totalCents}
          paying={paying}
          releasing={releasing}
          simulateFailure={simulateFailure}
          onSimulateFailureChange={onSimulateFailureChange}
          onPay={onPay}
          onRelease={onRelease}
        />
      </div>
    </PageContainer>
  )
}
