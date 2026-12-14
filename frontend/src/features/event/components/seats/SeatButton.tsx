import { motion } from 'motion/react'
import type { Seat } from '@/api/types.ts'
import { cn } from '@/lib/cn.ts'

const STATUS_CLASS: Record<Seat['status'], string> = {
  AVAILABLE: 'bg-ok-soft text-ok-ink ring-1 ring-ok/40 hover:bg-ok hover:text-white',
  HELD_BY_ME: 'bg-white text-accent ring-2 ring-accent/70',
  HELD_BY_OTHER: 'seat-hatch text-ink-3 ring-1 ring-line',
  BOOKED: 'bg-black/[0.07] text-ink-3',
}

const STATUS_TEXT: Record<Seat['status'], string> = {
  AVAILABLE: 'Available',
  HELD_BY_ME: 'Held by you',
  HELD_BY_OTHER: 'Held by someone else',
  BOOKED: 'Booked',
}

interface Props {
  seat: Seat
  selected: boolean
  onToggle: (seat: Seat) => void
  /** Fixed width and height (any CSS length). Omit to fill the grid cell. */
  size?: string
}

/** One seat. Springs on press and select. Only available seats are interactive. */
export function SeatButton({ seat, selected, onToggle, size }: Props) {
  const interactive = seat.status === 'AVAILABLE'
  const where = seat.row ? `Row ${seat.row}, seat ${seat.number}` : seat.label
  const status = selected ? 'Selected' : STATUS_TEXT[seat.status]
  return (
    <motion.button
      type="button"
      disabled={!interactive}
      aria-pressed={selected}
      aria-label={`${where}, ${status}`}
      title={`${where} \u00b7 ${status}`}
      onClick={() => onToggle(seat)}
      whileTap={interactive ? { scale: 0.85 } : undefined}
      animate={{ scale: selected ? 1.1 : 1 }}
      transition={{ type: 'spring', stiffness: 600, damping: 22 }}
      style={size ? { width: size, height: size, flex: 'none' } : undefined}
      className={cn(
        'flex aspect-square w-full items-center justify-center rounded-[10px] text-[11px] font-semibold transition-colors duration-150',
        selected ? 'bg-accent text-white shadow-[0_6px_14px_-4px_rgb(0_113_227/0.6)] ring-0' : STATUS_CLASS[seat.status],
        !interactive && 'cursor-not-allowed',
      )}
    >
      {seat.number}
    </motion.button>
  )
}
