import { useParams } from 'react-router-dom'
import { CheckoutContainer } from '../containers/CheckoutContainer.tsx'

/** `/events/:eventId/checkout` : review the held seats and pay before the hold expires. */
export function CheckoutPage() {
  const { eventId = '' } = useParams()
  return <CheckoutContainer eventId={eventId} />
}
