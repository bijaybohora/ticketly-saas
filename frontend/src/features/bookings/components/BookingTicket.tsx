import { motion } from 'motion/react'
import type { Booking } from '@/api/types.ts'
import { TotalRow } from '@/components/domain/TotalRow.tsx'
import { VenueDateLine } from '@/components/domain/VenueDateLine.tsx'
import { cardStyles } from '@/components/ui/cardStyles.ts'
import { Eyebrow } from '@/components/ui/Eyebrow.tsx'
import { formatEventDate } from '@/lib/format'
import { BookingLineItem } from './BookingLineItem.tsx'

/** The ticket: event on top, a dashed tear line, then seats, total and reference. */
export function BookingTicket({ booking, delay }: { booking: Booking; delay: number }) {
  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className={cardStyles('surface', 'mt-8 overflow-hidden')}>
      <div className="p-6 sm:p-8">
        <Eyebrow>Confirmed</Eyebrow>
        <h2 className="mt-1 text-[26px] font-semibold tracking-tight">{booking.eventName}</h2>
        <VenueDateLine venue={booking.venue} startsAt={booking.startsAt} className="mt-1 text-[15px] text-ink-2" />
      </div>
      <div className="border-t border-dashed border-line bg-white p-6 sm:p-8">
        <ul className="space-y-4">
          {booking.lines.map((l) => (
            <BookingLineItem key={l.tierName} line={l} />
          ))}
        </ul>
        <TotalRow label="Total paid (USD)" cents={booking.totalCents} size="md" className="mt-6 border-hairline" />
        <p className="mt-4 text-xs text-ink-3">
          Booking #{booking.id.slice(0, 8).toUpperCase()} · {formatEventDate(booking.createdAt)}
        </p>
      </div>
    </motion.section>
  )
}
