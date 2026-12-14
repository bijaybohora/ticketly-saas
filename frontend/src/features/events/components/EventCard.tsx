import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import type { EventSummary } from '@/api/types.ts'
import { PriceTag } from '@/components/domain/PriceTag.tsx'
import { IconLabel } from '@/components/ui/IconLabel.tsx'
import { getAvailabilityLevel } from '@/domain/availability.ts'
import { formatEventDate } from '@/lib/format'
import { eventAvailabilityLabel } from '../utils/availabilityLabel.ts'
import { EventCardCta } from './EventCardCta.tsx'
import { EventCardVisual } from './EventCardVisual.tsx'
import { TierPriceChip } from './TierPriceChip.tsx'

/** Apple-style product tile: soft visual on top, details below, lifts on hover. */
export function EventCard({ event, index }: { event: EventSummary; index: number }) {
  const level = getAvailabilityLevel(event.seatsAvailable, event.seatsTotal)
  const soldOut = level === 'sold'
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index, type: 'spring', stiffness: 260, damping: 28 }}
      whileHover={{ y: -6 }}
      className="group"
    >
      <Link to={`/events/${event.id}`} className="flex h-full flex-col overflow-hidden rounded-[28px] bg-surface shadow-card transition-shadow duration-300 hover:shadow-lift">
        <EventCardVisual category={event.category} level={level} availabilityLabel={eventAvailabilityLabel(level, event.seatsAvailable)} />
        <div className="flex flex-1 flex-col p-6">
          <h3 className="text-[22px] font-semibold leading-tight tracking-tight">{event.name}</h3>
          <IconLabel as="p" block icon="pin" iconClassName="h-4 w-4 flex-none" className="mt-2 text-[15px] text-ink-2">
            <span className="truncate">{event.venue}</span>
          </IconLabel>
          <IconLabel as="p" block icon="calendar" iconClassName="h-4 w-4 flex-none" className="mt-1 text-[15px] text-ink-2">
            {formatEventDate(event.startsAt)}
          </IconLabel>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {event.tiers.map((t) => (
              <TierPriceChip key={t.id} name={t.name} priceCents={t.priceCents} />
            ))}
          </div>
          <div className="mt-auto flex items-end justify-between pt-6">
            <PriceTag cents={event.fromPriceCents} caption="From" captionPlacement="above" />
            <EventCardCta soldOut={soldOut} />
          </div>
        </div>
      </Link>
    </motion.article>
  )
}
