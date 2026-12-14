import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { useBookings } from '../../api/hooks.ts'
import { LinkButton } from '../../components/ui/Button.tsx'
import { Icon } from '../../components/ui/Icon.tsx'
import { Skeleton } from '../../components/ui/Skeleton.tsx'
import { QueryError } from '../../components/ui/QueryError.tsx'
import { StateMessage } from '../../components/ui/StateMessage.tsx'
import { formatEventDate } from '../../lib/dates.ts'
import { formatUsd } from '../../lib/money.ts'

/** `/bookings` : the current user's confirmed bookings. */
export function BookingsPage() {
  const { data, isLoading, isError, error, refetch } = useBookings()
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6">
      <h1 className="text-[34px] font-semibold tracking-tight sm:text-[44px]">Your bookings</h1>
      <p className="mt-1 text-[17px] text-ink-2">Tickets you have bought as this user.</p>
      <div className="mt-8">
        {isError && !data ? (
          <QueryError error={error} title="Could not load bookings" onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="space-y-4">{[0, 1].map((i) => <Skeleton key={i} className="h-32 rounded-[28px]" />)}</div>
        ) : !data?.length ? (
          <div className="rounded-[28px] bg-surface py-12">
            <StateMessage icon="ticket" title="No bookings yet" body="Pick an event and grab your seats." />
            <div className="-mt-12 flex justify-center pb-4"><LinkButton to="/">Browse events</LinkButton></div>
          </div>
        ) : (
          <ul className="space-y-4">
            {data.map((b, i) => (
              <motion.li key={b.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Link to={`/bookings/${b.id}`} className="group flex items-center justify-between gap-4 rounded-[28px] bg-surface p-6 transition-all hover:-translate-y-0.5 hover:shadow-lift">
                  <div className="min-w-0">
                    <h2 className="truncate text-[19px] font-semibold tracking-tight">{b.eventName}</h2>
                    <p className="mt-1 text-sm text-ink-2">{b.venue} · {formatEventDate(b.startsAt)}</p>
                    <p className="mt-2 text-sm text-ink-3">{b.lines.flatMap((l) => l.seatLabels).join(', ')}</p>
                  </div>
                  <div className="flex flex-none items-center gap-3">
                    <span className="text-[19px] font-semibold">{formatUsd(b.totalCents)}</span>
                    <Icon name="chevronRight" className="h-5 w-5 text-ink-3 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
