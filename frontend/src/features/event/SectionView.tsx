import { motion } from 'motion/react'
import { useMemo } from 'react'
import { useSeats } from '../../api/hooks.ts'
import type { EventDetail, Seat, Section } from '../../api/types.ts'
import { Icon } from '../../components/ui/Icon.tsx'
import { LevelBadge } from '../../components/ui/LevelBadge.tsx'
import { QueryError } from '../../components/ui/QueryError.tsx'
import { Skeleton } from '../../components/ui/Skeleton.tsx'
import { LEVEL_COLORS, getAvailabilityLevel } from '../../lib/availability.ts'
import { cn } from '../../lib/cn.ts'
import { formatUsd } from '../../lib/money.ts'
import { focalPoint } from '../../lib/venue.ts'
import { useSelection } from '../../state/selection.ts'
import { SeatButton } from './SeatButton.tsx'
import { SeatLegend } from './SeatLegend.tsx'
import { usePruneTakenSeats } from './useSeatSelection.ts'

const SEAT_SIZE = 'clamp(20px, 5.4vw, 40px)'

/** Rows curve around the stage or pitch: edge seats sit a little higher than the middle. */
function SeatRows({ section, seats, selectedIds, onToggle }: { section: Section; seats: Seat[]; selectedIds: Set<string>; onToggle: (seat: Seat) => void }) {
  const rows = useMemo(() => {
    const byRow = new Map<string, Seat[]>()
    for (const s of seats) byRow.set(s.row ?? '', [...(byRow.get(s.row ?? '') ?? []), s])
    return [...byRow.entries()]
  }, [seats])
  const perRow = section.seatsPerRow ?? 1
  const offset = (i: number) => Math.round(Math.pow(i - (perRow - 1) / 2, 2) * 0.9)
  const maxOffset = offset(0)

  return (
    <div className="mx-auto w-fit space-y-1">
      {rows.map(([row, rowSeats], r) => (
        <motion.div key={row} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: r * 0.04 }} className="flex items-start justify-center gap-1 sm:gap-2">
          <span className="w-4 flex-none text-center text-xs font-medium text-ink-3" style={{ paddingTop: maxOffset }}>{row}</span>
          <div className="flex items-start gap-1 sm:gap-2">
            {rowSeats.map((s, i) => (
              <div key={s.id} style={{ marginTop: maxOffset - offset(i) }}>
                <SeatButton seat={s} selected={selectedIds.has(s.id)} onToggle={onToggle} size={SEAT_SIZE} />
              </div>
            ))}
          </div>
          <span className="w-4 flex-none text-center text-xs font-medium text-ink-3" style={{ paddingTop: maxOffset }}>{row}</span>
        </motion.div>
      ))}
    </div>
  )
}

/** Seats of one section, with a switcher to jump to another section without going back to the map. */
export function SectionView({
  event,
  section,
  selectedIds,
  onToggle,
  onBack,
  onOpenSection,
}: {
  event: EventDetail
  section: Section
  selectedIds: Set<string>
  onToggle: (seat: Seat, section: Section) => void
  onBack: () => void
  onOpenSection: (id: string) => void
}) {
  const { data, isLoading, isError, error, refetch } = useSeats(event.id, section.id)
  const tier = event.tiers.find((t) => t.id === section.tierId)!
  const level = getAvailabilityLevel(section.seatsAvailable, section.seatsTotal)
  const seats = data?.sectionId === section.id ? data.seats : undefined
  const focal = focalPoint(event.category)

  // Drop selected seats that someone else just took (seen on the next poll).
  const selection = useSelection(event.id)
  usePruneTakenSeats(seats, selection.seats, selection.remove)

  return (
    <div className="rounded-[28px] bg-surface p-5 sm:p-8">
      <button onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-[15px] text-link hover:underline">
        <Icon name="chevronLeft" className="h-4 w-4" />
        Venue map
      </button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex flex-wrap items-center gap-2 text-[26px] font-semibold tracking-tight">
            {section.name} <LevelBadge level={level} />
          </h2>
          <p className="mt-1 text-[15px] text-ink-2">
            {tier.name} · {section.seatsAvailable} of {section.seatsTotal} seats available
          </p>
        </div>
        <div className="text-right">
          <p className="text-[28px] font-semibold leading-none tracking-tight">{formatUsd(tier.priceCents)}</p>
          <p className="mt-1 text-xs text-ink-3">per seat</p>
        </div>
      </div>

      <div className="-mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Sections">
        {event.sections.map((s) => {
          const lv = getAvailabilityLevel(s.seatsAvailable, s.seatsTotal)
          const active = s.id === section.id
          return (
            <button
              key={s.id}
              role="tab"
              aria-selected={active}
              onClick={() => onOpenSection(s.id)}
              className={cn('flex-none rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors', active ? 'bg-accent text-white' : LEVEL_COLORS[lv].badge)}
            >
              {s.code} · {s.seatsAvailable || 'sold'}
            </button>
          )
        })}
      </div>

      <div className="mx-auto mt-7 max-w-md rounded-b-[60px] bg-accent-soft py-2 text-center text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">{focal} this way</div>

      {level === 'sold' && <p className="mt-5 rounded-2xl bg-bad-soft px-4 py-3 text-center text-sm font-medium text-bad-ink">This section is sold out. Try another section above.</p>}

      <div className="mt-7 overflow-x-auto pb-1">
        {isError && !seats ? (
          <QueryError compact error={error} title="Could not load seats" onRetry={() => refetch()} />
        ) : seats && !seats.length ? (
          <p className="rounded-2xl bg-white px-4 py-6 text-center text-sm text-ink-2">No seats in this section.</p>
        ) : isLoading || !seats ? (
          <div className="mx-auto w-fit space-y-2" aria-busy="true">
            {Array.from({ length: section.rows ?? 3 }, (_, r) => (
              <div key={r} className="flex gap-2">
                {Array.from({ length: section.seatsPerRow ?? 8 }, (_, i) => (
                  <Skeleton key={i} onSurface className="h-8 w-8 rounded-[10px]" />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <SeatRows key={section.id} section={section} seats={seats} selectedIds={selectedIds} onToggle={(s) => onToggle(s, section)} />
        )}
      </div>

      <div className="mt-7 border-t border-hairline pt-4">
        <SeatLegend />
      </div>
    </div>
  )
}
