import { useParams } from 'react-router-dom'
import { ResultState } from '../components/ResultState.tsx'

/** `/events/:eventId/payment-failed` : the simulated payment was declined and the seats were released. */
export function PaymentFailedPage() {
  const { eventId = '' } = useParams()
  return <ResultState tone="bad" icon="alert" title="Payment failed" body="Your card was not charged and the seats were released. Pick them again if they are still available." eventId={eventId} />
}
