import { motion } from 'motion/react'
import { useSeats } from '../../api/hooks.ts'
import type { EventDetail, Seat, Section } from '../../api/types.ts'
import { LevelBadge } from '../../components/ui/LevelBadge.tsx'
import { QueryError } from '../../components/ui/QueryError.tsx'
import { Skeleton } from '../../components/ui/Skeleton.tsx'
import { LEVEL_COLORS, getAvailabilityLevel } from '../../lib/availability.ts'
import { formatUsd } from '../../lib/money.ts'
import { useSelection } from '../../state/selection.ts'
import { SeatButton } from './SeatButton.tsx'
import { usePruneTakenSeats } from './useSeatSelection.ts'

/** FLAT layout: one card per tier with a plain grid of seats. */
export function FlatTierGrid({ event, section, selectedIds, onToggle }: { event: EventDetail; section: Section; selectedIds: Set<string>; onToggle: (seat: Seat, section: Section) => void }) {
  const { data, isLoading, isError, error, refetch } = useSeats(event.id, section.id)
  const tier = event.tiers.find((t) => t.id === section.tierId)!
  const level = getAvailabilityLevel(section.seatsAvailable, section.seatsTotal)
  const pct = section.seatsTotal ? Math.max((section.seatsAvailable / section.seatsTotal) * 100, section.seatsAvailable ? 2 : 0) : 0
  const selection = useSelection(event.id)
  usePruneTakenSeats(data?.seats, selection.seats, selection.remove)

  return (
    <section className="rounded-[28px] bg-surface p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex flex-wrap items-center gap-2 text-[22px] font-semibold tracking-tight">
            {tier.name} <LevelBadge level={level} />
          </h3>
          <p className="mt-1 text-[15px] text-ink-2">
            {section.seatsAvailable} of {section.seatsTotal} available
          </p>
        </div>
        <div className="text-right">
          <p className="text-[28px] font-semibold leading-none tracking-tight">{formatUsd(tier.priceCents)}</p>
          <p className="mt-1 text-xs text-ink-3">per seat</p>
        </div>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-black/[0.06]" aria-hidden="true">
        <motion.div className="h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: [0.28, 0.11, 0.32, 1] }} style={{ background: LEVEL_COLORS[level].stroke }} />
      </div>
      {isError && !data ? (
        <QueryError compact error={error} title="Could not load seats" onRetry={() => refetch()} />
      ) : data && !data.seats.length ? (
        <p className="mt-6 rounded-2xl bg-white px-4 py-6 text-center text-sm text-ink-2">No seats in this tier.</p>
      ) : (
        <div className="mt-6 grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(40px, 1fr))' }} aria-busy={isLoading}>
          {isLoading || !data
            ? Array.from({ length: Math.min(section.seatsTotal || 12, 24) }, (_, i) => <Skeleton key={i} onSurface className="aspect-square rounded-[10px]" />)
            : data.seats.map((s) => <SeatButton key={s.id} seat={s} selected={selectedIds.has(s.id)} onToggle={(seat) => onToggle(seat, section)} />)}
        </div>
      )}
    </section>
  )
}
