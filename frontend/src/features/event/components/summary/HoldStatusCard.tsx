import { Icon } from '@/components/ui/Icon.tsx'
import { formatClock, formatUsd } from '@/lib/format'

interface Props {
  remainingMs: number
  seatCount: number
  totalCents: number
}

/** Blue card with the hold countdown, seat count and price. */
export function HoldStatusCard({ remainingMs, seatCount, totalCents }: Props) {
  return (
    <div className="rounded-2xl bg-accent-soft p-5">
      <p className="flex items-center gap-2 text-sm font-semibold text-accent">
        <Icon name="lock" /> Seats on hold
      </p>
      <p className="mt-1 text-[40px] font-semibold tabular-nums leading-none tracking-tight text-accent">{formatClock(remainingMs)}</p>
      <p className="mt-2 text-sm text-ink-2">
        {seatCount} {seatCount === 1 ? 'seat' : 'seats'} · {formatUsd(totalCents)}
      </p>
    </div>
  )
}
