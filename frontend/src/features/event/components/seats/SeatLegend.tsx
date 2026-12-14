import { cn } from '@/lib/cn.ts'

const ITEMS = [
  { label: 'Available', cls: 'bg-ok-soft ring-1 ring-ok/40' },
  { label: 'Selected', cls: 'bg-accent' },
  { label: 'Held by you', cls: 'bg-white ring-2 ring-accent/70' },
  { label: 'Held by someone', cls: 'seat-hatch ring-1 ring-line' },
  { label: 'Booked', cls: 'bg-black/[0.07]' },
]

/** Key to the seat colours. */
export function SeatLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Seat legend">
      {ITEMS.map((i) => (
        <li key={i.label} className="flex items-center gap-2 text-xs text-ink-2">
          <span className={cn('h-4 w-4 rounded-[5px]', i.cls)} />
          {i.label}
        </li>
      ))}
    </ul>
  )
}
