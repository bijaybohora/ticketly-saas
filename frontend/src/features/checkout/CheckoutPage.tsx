import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { isApiError } from '../../api/errors.ts'
import { newIdempotencyKey, useEvent, useHold, useOnHoldExpired, usePayHold, useReleaseHold } from '../../api/hooks.ts'
import { Button } from '../../components/ui/Button.tsx'
import { Icon } from '../../components/ui/Icon.tsx'
import { Skeleton } from '../../components/ui/Skeleton.tsx'
import { QueryError } from '../../components/ui/QueryError.tsx'
import { StateMessage } from '../../components/ui/StateMessage.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { formatEventDate } from '../../lib/dates.ts'
import { HOLD_MINUTES } from '../../lib/venue.ts'
import { formatUsd } from '../../lib/money.ts'
import { useCountdown } from '../../lib/useCountdown.ts'
import { CountdownRing } from './CountdownRing.tsx'
import type { Hold } from '../../api/types.ts'

function groupItems(hold: Hold) {
  const by = new Map<string, { tierName: string; labels: string[]; cents: number }>()
  for (const i of hold.items) {
    const g = by.get(i.tierId) ?? { tierName: i.tierName, labels: [], cents: 0 }
    g.labels.push(i.label)
    g.cents += i.priceCents
    by.set(i.tierId, g)
  }
  return [...by.values()]
}

function Checkout({ eventId, hold }: { eventId: string; hold: Hold }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { data: event } = useEvent(eventId)
  const pay = usePayHold(eventId)
  const release = useReleaseHold(eventId)
  const clearHold = useOnHoldExpired(eventId)
  const [simulateFailure, setSimulateFailure] = useState(false)
  // One key per checkout attempt: a double click or a retry after a network error books only once.
  const keyRef = useRef(newIdempotencyKey())

  const expire = () => {
    clearHold()
    navigate(`/events/${eventId}/hold-expired`, { replace: true })
  }
  const { remainingMs } = useCountdown(hold.expiresAt, expire)
  const groups = groupItems(hold)

  const onPay = () => {
    pay.mutate(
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

  return (
    <div className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6">
      <Link to={`/events/${eventId}`} className="inline-flex items-center gap-1 text-[15px] text-link hover:underline">
        <Icon name="chevronLeft" className="h-4 w-4" /> Back to seats
      </Link>
      <h1 className="mt-4 text-[34px] font-semibold tracking-tight sm:text-[44px]">Checkout</h1>
      <p className="mt-1 text-[17px] text-ink-2">Complete your payment before the timer runs out.</p>

      <div className="mt-8 grid items-start gap-6 md:grid-cols-[1fr_300px]">
        <section className="rounded-[28px] bg-surface p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent">{event?.name ?? ' '}</p>
          <p className="mt-1 text-[15px] text-ink-2">{event ? `${event.venue} · ${formatEventDate(event.startsAt)}` : ' '}</p>
          <ul className="mt-6 space-y-3">
            {groups.map((g) => (
              <li key={g.tierName} className="rounded-2xl bg-white p-4">
                <div className="flex items-center justify-between text-[15px]">
                  <span className="font-semibold">
                    {g.tierName} <span className="font-normal text-ink-3">× {g.labels.length}</span>
                  </span>
                  <span className="font-semibold">{formatUsd(g.cents)}</span>
                </div>
                <p className="mt-1.5 text-sm text-ink-2">{g.labels.join(', ')}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-end justify-between border-t border-line pt-5">
            <span className="text-[15px] text-ink-2">Total (USD)</span>
            <span className="text-[34px] font-semibold leading-none tracking-tight">{formatUsd(hold.totalCents)}</span>
          </div>
        </section>

        <aside className="flex flex-col items-center rounded-[28px] bg-white p-6 shadow-lift ring-1 ring-hairline">
          <CountdownRing remainingMs={remainingMs} totalMs={HOLD_MINUTES * 60_000} />
          <p className="mt-3 text-center text-sm text-ink-2">Your seats are reserved just for you.</p>
          <Button size="lg" className="mt-5 w-full" onClick={onPay} disabled={pay.isPending}>
            {pay.isPending ? (
              <>
                <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }} className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white" />
                Processing…
              </>
            ) : (
              `Pay ${formatUsd(hold.totalCents)}`
            )}
          </Button>
          <Button variant="ghost" className="mt-1 w-full text-ink-2" disabled={pay.isPending || release.isPending} onClick={() =>
              release.mutate(undefined, {
                onSuccess: () => navigate(`/events/${eventId}`),
                onError: () => toast({ kind: 'error', title: 'Could not release your seats', body: 'Please try again.' }),
              })
            }>
            Release seats
          </Button>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-ink-3">
            <input type="checkbox" checked={simulateFailure} onChange={(e) => setSimulateFailure(e.target.checked)} className="accent-[#0071e3]" />
            Demo: make this payment fail
          </label>
          <p className="mt-3 text-center text-[11px] text-ink-3">Payment is simulated. No card needed.</p>
        </aside>
      </div>
    </div>
  )
}

/** `/events/:eventId/checkout` : review the held seats and pay before the hold expires. */
export function CheckoutPage() {
  const { eventId = '' } = useParams()
  const navigate = useNavigate()
  const { data: hold, isLoading, isError, error, refetch } = useHold(eventId)
  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6" aria-busy="true">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="mt-8 h-72 rounded-[28px]" />
      </div>
    )
  }
  if (isError && !hold) return <QueryError error={error} title="Could not load your hold" onRetry={() => refetch()} />
  if (!hold) {
    return <StateMessage icon="clock" title="No seats on hold" body="Pick your seats first, then come back to pay." actionLabel="Choose seats" onAction={() => navigate(`/events/${eventId}`)} />
  }
  return <Checkout eventId={eventId} hold={hold} />
}
