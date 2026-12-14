import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import type { EventCategory, EventSummary } from '../../api/types.ts'
import { Icon, CATEGORY_ICON } from '../../components/ui/Icon.tsx'
import { LevelBadge } from '../../components/ui/LevelBadge.tsx'
import { getAvailabilityLevel } from '../../lib/availability.ts'
import { cn } from '../../lib/cn.ts'
import { formatEventDate } from '../../lib/dates.ts'
import { formatUsd } from '../../lib/money.ts'

const VISUAL: Record<EventCategory, string> = {
  CONCERT: 'from-[#dbeaff] to-[#f3f8ff]',
  SPORTS: 'from-[#cfe3ff] to-[#eef5ff]',
  THEATRE: 'from-[#e3efff] to-[#f7faff]',
}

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
        <div className={cn('relative flex h-44 items-center justify-center bg-gradient-to-br', VISUAL[event.category], soldOut && 'grayscale')}>
          <motion.span whileHover={{ scale: 1.08, rotate: -4 }} className="flex h-20 w-20 items-center justify-center rounded-[26px] bg-white/80 text-accent shadow-card backdrop-blur">
            <Icon name={CATEGORY_ICON[event.category]} className="h-9 w-9" strokeWidth={1.6} />
          </motion.span>
          <div className="absolute right-4 top-4">
            <LevelBadge level={level}>{soldOut ? 'Sold out' : level === 'ok' ? `${event.seatsAvailable} seats left` : `${level === 'filling' ? 'Filling fast' : 'Almost gone'} \u00b7 ${event.seatsAvailable} left`}</LevelBadge>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-6">
          <h3 className="text-[22px] font-semibold leading-tight tracking-tight">{event.name}</h3>
          <p className="mt-2 flex items-center gap-1.5 text-[15px] text-ink-2">
            <Icon name="pin" className="h-4 w-4 flex-none" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[15px] text-ink-2">
            <Icon name="calendar" className="h-4 w-4 flex-none" />
            {formatEventDate(event.startsAt)}
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {event.tiers.map((t) => (
              <span key={t.id} className="rounded-full bg-white px-2.5 py-1 text-xs text-ink-2 ring-1 ring-hairline">
                {t.name} <span className="font-semibold text-ink">{formatUsd(t.priceCents)}</span>
              </span>
            ))}
          </div>
          <div className="mt-auto flex items-end justify-between pt-6">
            <div>
              <p className="text-xs text-ink-3">From</p>
              <p className="text-[28px] font-semibold leading-none tracking-tight">{formatUsd(event.fromPriceCents)}</p>
            </div>
            <span className={cn('inline-flex h-10 items-center gap-1 rounded-full px-5 text-[15px] font-medium transition-colors', soldOut ? 'bg-black/[0.06] text-ink-3' : 'bg-accent text-white group-hover:bg-accent-hover')}>
              {soldOut ? 'Sold out' : 'Select seats'}
              {!soldOut && <Icon name="chevronRight" className="h-4 w-4" />}
            </span>
          </div>
        </div>
      </Link>
    </motion.article>
  )
}
