import type { Hold } from '@/api/types.ts'
import { CheckoutView } from '../components/CheckoutView.tsx'
import { useCheckoutSession } from '../hooks/useCheckoutSession.ts'

/** Wires an active hold to the checkout screen: live timer, pay and release. */
export function CheckoutSessionContainer({ eventId, hold }: { eventId: string; hold: Hold }) {
  const session = useCheckoutSession(eventId, hold)
  return (
    <CheckoutView
      eventId={eventId}
      eventName={session.event?.name}
      venue={session.event?.venue}
      startsAt={session.event?.startsAt}
      groups={session.groups}
      totalCents={hold.totalCents}
      remainingMs={session.remainingMs}
      paying={session.isPaying}
      releasing={session.isReleasing}
      simulateFailure={session.simulateFailure}
      onSimulateFailureChange={session.setSimulateFailure}
      onPay={session.pay}
      onRelease={session.release}
    />
  )
}
