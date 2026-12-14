import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isApiError } from '@/api/errors.ts'
import { newIdempotencyKey, useEvent, useOnHoldExpired, usePayHold, useReleaseHold } from '@/api/hooks.ts'
import type { Hold } from '@/api/types.ts'
import { useToast } from '@/components/feedback'
import { useCountdown } from '@/hooks/useCountdown.ts'
import { groupHoldItems } from '../utils/groupHoldItems.ts'

/** Everything the checkout screen needs: the order, the live timer, and the pay / release actions. */
export function useCheckoutSession(eventId: string, hold: Hold) {
  const navigate = useNavigate()
  const toast = useToast()
  const { data: event } = useEvent(eventId)
  const payMutation = usePayHold(eventId)
  const releaseMutation = useReleaseHold(eventId)
  const clearHold = useOnHoldExpired(eventId)
  const [simulateFailure, setSimulateFailure] = useState(false)
  // One key per checkout attempt: a double click or a retry after a network error books only once.
  const keyRef = useRef(newIdempotencyKey())

  const expire = () => {
    clearHold()
    navigate(`/events/${eventId}/hold-expired`, { replace: true })
  }
  const { remainingMs } = useCountdown(hold.expiresAt, expire)

  const pay = () => {
    payMutation.mutate(
      { idempotencyKey: keyRef.current, simulateFailure: simulateFailure || undefined },
      {
        onSuccess: (booking) => navigate(`/bookings/${booking.id}`, { replace: true, state: { justBooked: true } }),
        onError: (err) => {
          if (isApiError(err) && err.code === 'PAYMENT_FAILED') {
            keyRef.current = newIdempotencyKey()
            navigate(`/events/${eventId}/payment-failed`, { replace: true })
          } else if (isApiError(err) && err.code === 'HOLD_EXPIRED') {
            navigate(`/events/${eventId}/hold-expired`, { replace: true })
          } else {
            toast({ kind: 'error', title: 'Something went wrong', body: 'Your payment was not taken. Please try again.' })
          }
        },
      },
    )
  }

  const release = () => {
    releaseMutation.mutate(undefined, {
      onSuccess: () => navigate(`/events/${eventId}`),
      onError: () => toast({ kind: 'error', title: 'Could not release your seats', body: 'Please try again.' }),
    })
  }

  return {
    event,
    groups: groupHoldItems(hold),
    remainingMs,
    simulateFailure,
    setSimulateFailure,
    isPaying: payMutation.isPending,
    isReleasing: releaseMutation.isPending,
    pay,
    release,
  }
}
