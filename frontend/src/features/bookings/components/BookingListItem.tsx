import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import type { Booking } from '@/api/types.ts'
import { VenueDateLine } from '@/components/domain/VenueDateLine.tsx'
import { Icon } from '@/components/ui/Icon.tsx'
import { formatUsd } from '@/lib/format'

/** One row in the bookings list: event, seats, total. Links to the booking. */
export function BookingListItem({ booking, index }: { booking: Booking; index: number }) {
  return (
    <motion.li initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
      <Link to={`/bookings/${booking.id}`} className="group flex items-center justify-between gap-4 rounded-[28px] bg-surface p-6 transition-all hover:-translate-y-0.5 hover:shadow-lift">
        <div className="min-w-0">
          <h2 className="truncate text-[19px] font-semibold tracking-tight">{booking.eventName}</h2>
          <VenueDateLine venue={booking.venue} startsAt={booking.startsAt} className="mt-1 text-sm text-ink-2" />
          <p className="mt-2 text-sm text-ink-3">{booking.lines.flatMap((l) => l.seatLabels).join(', ')}</p>
        </div>
        <div className="flex flex-none items-center gap-3">
          <span className="text-[19px] font-semibold">{formatUsd(booking.totalCents)}</span>
          <Icon name="chevronRight" className="h-5 w-5 text-ink-3 transition-transform group-hover:translate-x-0.5" />
        </div>
      </Link>
    </motion.li>
  )
}
