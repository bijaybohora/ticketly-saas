import { useNavigate } from 'react-router-dom'
import { useHold } from '@/api/hooks.ts'
import { QueryError } from '@/components/feedback/QueryError.tsx'
import { StateMessage } from '@/components/feedback/StateMessage.tsx'
import { CheckoutSkeleton } from '../components/CheckoutSkeleton.tsx'
import { CheckoutSessionContainer } from './CheckoutSessionContainer.tsx'

/** Loads the user's hold and picks the right state: loading, error, no hold, or checkout. */
export function CheckoutContainer({ eventId }: { eventId: string }) {
  const navigate = useNavigate()
  const { data: hold, isLoading, isError, error, refetch } = useHold(eventId)
  if (isLoading) return <CheckoutSkeleton />
  if (isError && !hold) return <QueryError error={error} title="Could not load your hold" onRetry={() => refetch()} />
  if (!hold) {
    return <StateMessage icon="clock" title="No seats on hold" body="Pick your seats first, then come back to pay." actionLabel="Choose seats" onAction={() => navigate(`/events/${eventId}`)} />
  }
  return <CheckoutSessionContainer eventId={eventId} hold={hold} />
}
