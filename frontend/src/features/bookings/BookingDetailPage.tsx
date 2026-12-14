import { motion } from 'motion/react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { isApiError } from '../../api/errors.ts'
import { useBooking } from '../../api/hooks.ts'
import { Icon } from '../../components/ui/Icon.tsx'
import { Skeleton } from '../../components/ui/Skeleton.tsx'
import { QueryError } from '../../components/ui/QueryError.tsx'
import { StateMessage } from '../../components/ui/StateMessage.tsx'
import { formatEventDate } from '../../lib/dates.ts'
import { formatUsd } from '../../lib/money.ts'

/** `/bookings/:bookingId` : one booking. Shows a confirmation header right after paying. */
export function BookingDetailPage() {
  const { bookingId = '' } = useParams()
  const justBooked = (useLocation().state as { justBooked?: boolean } | null)?.justBooked
  const navigate = useNavigate()
  const { data: b, isLoading, isError, error, refetch } = useBooking(bookingId)

  if (isLoading) return <div className="mx-auto max-w-2xl px-4 py-10"><Skeleton className="h-80 rounded-[28px]" /></div>
  if (isError && !b && isApiError(error) && error.code === 'BOOKING_NOT_FOUND') {
    return <StateMessage icon="ticket" title="Booking not found" body="It may belong to a different user. Try switching user in the header." actionLabel="All bookings" onAction={() => navigate('/bookings')} />
  }
  if (!b) return <QueryError error={error} title="Could not load this booking" onRetry={() => refetch()} />

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-10 sm:px-6">
      {justBooked ? (
        <div className="flex flex-col items-center text-center">
          <motion.span initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 340, damping: 14 }} className="flex h-20 w-20 items-center justify-center rounded-full bg-ok-soft text-ok-ink">
            <motion.svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <motion.polyline points="20 6 9 17 4 12" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2, duration: 0.45 }} />
            </motion.svg>
          </motion.span>
          <h1 className="mt-6 text-[34px] font-semibold tracking-tight sm:text-[44px]">You are going!</h1>
          <p className="mt-2 text-[17px] text-ink-2">Payment received. Your seats are confirmed.</p>
        </div>
      ) : (
        <>
          <Link to="/bookings" className="inline-flex items-center gap-1 text-[15px] text-link hover:underline"><Icon name="chevronLeft" className="h-4 w-4" /> Bookings</Link>
          <h1 className="mt-4 text-[34px] font-semibold tracking-tight">Booking details</h1>
        </>
      )}

      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: justBooked ? 0.35 : 0 }} className="mt-8 overflow-hidden rounded-[28px] bg-surface">
        <div className="p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent">Confirmed</p>
          <h2 className="mt-1 text-[26px] font-semibold tracking-tight">{b.eventName}</h2>
          <p className="mt-1 text-[15px] text-ink-2">{b.venue} · {formatEventDate(b.startsAt)}</p>
        </div>
        <div className="border-t border-dashed border-line bg-white p-6 sm:p-8">
          <ul className="space-y-4">
            {b.lines.map((l) => (
              <li key={l.tierName}>
                <div className="flex items-center justify-between text-[15px]">
                  <span className="font-semibold">{l.tierName} <span className="font-normal text-ink-3">× {l.seatLabels.length}</span></span>
                  <span className="font-semibold">{formatUsd(l.subtotalCents)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {l.seatLabels.map((s) => <span key={s} className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">{s}</span>)}
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-end justify-between border-t border-hairline pt-5">
            <span className="text-[15px] text-ink-2">Total paid (USD)</span>
            <span className="text-[30px] font-semibold leading-none tracking-tight">{formatUsd(b.totalCents)}</span>
          </div>
          <p className="mt-4 text-xs text-ink-3">Booking #{b.id.slice(0, 8).toUpperCase()} · {formatEventDate(b.createdAt)}</p>
        </div>
      </motion.section>
      <div className="mt-8 text-center"><Link to="/" className="text-[15px] text-link hover:underline">Browse more events</Link></div>
    </div>
  )
}
