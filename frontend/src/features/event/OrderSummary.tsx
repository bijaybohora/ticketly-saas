import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import type { EventDetail, Hold } from '../../api/types.ts'
import { Button, LinkButton } from '../../components/ui/Button.tsx'
import { AnimatedPrice } from '../../components/ui/AnimatedNumber.tsx'
import { Icon } from '../../components/ui/Icon.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { Skeleton } from '../../components/ui/Skeleton.tsx'
import { HOLD_MINUTES } from '../../lib/venue.ts'
import { formatClock } from '../../lib/dates.ts'
import { useCountdown } from '../../lib/useCountdown.ts'
import { useOnHoldExpired } from '../../api/hooks.ts'
import { formatUsd } from '../../lib/money.ts'
import type { SelectedSeat } from '../../state/selection.ts'

interface Props {
  event: EventDetail
  seats: SelectedSeat[]
  totalCents: number
  hold: Hold | null | undefined
  holdLoading: boolean
  holding: boolean
  releasing: boolean
  onHold: () => void
  onClear: () => void
  onRelease: () => void
}

function group(event: EventDetail, seats: SelectedSeat[]) {
  const order = new Map(event.tiers.map((t) => [t.id, t.sortOrder]))
  const by = new Map<string, { tierName: string; seats: SelectedSeat[]; cents: number; order: number }>()
  for (const s of seats) {
    const g = by.get(s.tierId) ?? { tierName: s.tierName, seats: [], cents: 0, order: order.get(s.tierId) ?? 0 }
    g.seats.push(s)
    g.cents += s.priceCents
    by.set(s.tierId, g)
  }
  return [...by.entries()].sort((a, b) => a[1].order - b[1].order)
}

function ActiveHold({ event, hold, releasing, onRelease }: { event: EventDetail; hold: Hold; releasing: boolean; onRelease: () => void }) {
  const toast = useToast()
  const release = useOnHoldExpired(event.id)
  const expired = () => {
    release()
    toast({ kind: 'error', title: 'Your hold expired', body: 'The seats are available to others again.' })
  }
  const { remainingMs } = useCountdown(hold.expiresAt, expired)
  return (
    <div>
      <div className="rounded-2xl bg-accent-soft p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-accent">
          <Icon name="lock" /> Seats on hold
        </p>
        <p className="mt-1 text-[40px] font-semibold tabular-nums leading-none tracking-tight text-accent">{formatClock(remainingMs)}</p>
        <p className="mt-2 text-sm text-ink-2">
          {hold.items.length} {hold.items.length === 1 ? 'seat' : 'seats'} · {formatUsd(hold.totalCents)}
        </p>
      </div>
      <LinkButton to={`/events/${event.id}/checkout`} size="lg" className="mt-4 w-full">
        Continue to checkout
      </LinkButton>
      <Button variant="ghost" className="mt-1 w-full text-ink-2" onClick={onRelease} disabled={releasing}>
        Release seats
      </Button>
    </div>
  )
}

function Selection({ event, seats, totalCents, holding, onHold, onClear }: Pick<Props, 'event' | 'seats' | 'totalCents' | 'holding' | 'onHold' | 'onClear'>) {
  const groups = useMemo(() => group(event, seats), [event, seats])
  if (!seats.length) {
    return (
      <div className="rounded-2xl border border-dashed border-line p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink-2">
          <Icon name="ticket" className="h-5 w-5" />
        </span>
        <p className="mt-3 text-[15px] font-semibold">No seats selected</p>
        <p className="mt-1 text-sm text-ink-2">Tap a green seat to add it.</p>
      </div>
    )
  }
  return (
    <div>
      <ul className="space-y-3">
        <AnimatePresence initial={false}>
          {groups.map(([tierId, g]) => (
            <motion.li key={tierId} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="rounded-2xl bg-surface p-4">
                <div className="flex items-center justify-between text-[15px]">
                  <span className="font-semibold">
                    {g.tierName} <span className="font-normal text-ink-3">× {g.seats.length}</span>
                  </span>
                  <span className="font-semibold">{formatUsd(g.cents)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <AnimatePresence initial={false}>
                    {g.seats.map((s) => (
                      <motion.span key={s.id} layout initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-accent ring-1 ring-accent/25">
                        {s.label}
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <div className="mt-5 flex items-end justify-between border-t border-hairline pt-5">
        <span className="text-[15px] text-ink-2">Total</span>
        <AnimatedPrice cents={totalCents} className="text-[34px] font-semibold leading-none tracking-tight" />
      </div>
      <Button size="lg" className="mt-5 w-full" onClick={onHold} disabled={holding}>
        {holding ? 'Reserving…' : `Hold seats for ${HOLD_MINUTES}:00`}
      </Button>
      <Button variant="ghost" className="mt-1 w-full text-ink-2" onClick={onClear} disabled={holding}>
        Clear selection
      </Button>
      <p className="mt-3 text-center text-xs leading-relaxed text-ink-3">Seats stay reserved for {HOLD_MINUTES} minutes while you pay. The final price is calculated on our server.</p>
    </div>
  )
}

function Panel(props: Props) {
  if (props.holdLoading && !props.seats.length) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-20" />
        <Skeleton className="h-12 rounded-full" />
      </div>
    )
  }
  return props.hold ? <ActiveHold event={props.event} hold={props.hold} releasing={props.releasing} onRelease={props.onRelease} /> : <Selection {...props} />
}

/** Desktop: sticky card on the right. Mobile: bottom bar that opens a sheet. */
export function OrderSummary(props: Props) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const count = props.hold ? props.hold.items.length : props.seats.length
  const total = props.hold ? props.hold.totalCents : props.totalCents

  return (
    <>
      <aside className="hidden lg:block">
        <div className="sticky top-20 rounded-[28px] bg-white p-6 shadow-lift ring-1 ring-hairline">
          <h2 className="mb-4 text-[19px] font-semibold tracking-tight">Your selection</h2>
          <Panel {...props} />
        </div>
      </aside>

      <AnimatePresence>
        {count > 0 && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-white/80 p-3 backdrop-blur-xl lg:hidden">
            <div className="mx-auto flex max-w-xl items-center gap-3">
              <button onClick={() => setSheetOpen(true)} className="flex-1 text-left">
                <p className="text-xs text-ink-3">
                  {count} {count === 1 ? 'seat' : 'seats'}
                  {props.hold ? ' on hold' : ''} · details
                </p>
                <p className="text-xl font-semibold tracking-tight">{formatUsd(total)}</p>
              </button>
              {props.hold ? (
                <LinkButton to={`/events/${props.event.id}/checkout`} size="lg">
                  Checkout
                </LinkButton>
              ) : (
                <Button size="lg" onClick={props.onHold} disabled={props.holding}>
                  {props.holding ? 'Reserving…' : 'Hold seats'}
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sheetOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheetOpen(false)} className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => info.offset.y > 120 && setSheetOpen(false)}
              className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[28px] bg-white p-6 pb-10 shadow-lift"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-black/15" />
              <h2 className="mb-4 text-[19px] font-semibold tracking-tight">Your selection</h2>
              <Panel {...props} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
