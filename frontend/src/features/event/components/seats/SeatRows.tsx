import { motion } from 'motion/react'
import { useMemo } from 'react'
import type { Seat } from '@/api/types.ts'
import { seatCurveOffset } from '../../utils/seatCurve.ts'
import { SeatButton } from './SeatButton.tsx'

const SEAT_SIZE = 'clamp(20px, 5.4vw, 40px)'

interface Props {
  seatsPerRow: number
  seats: Seat[]
  selectedIds: Set<string>
  onToggle: (seat: Seat) => void
}

/** Seats grouped by row, curving around the stage or pitch. */
export function SeatRows({ seatsPerRow, seats, selectedIds, onToggle }: Props) {
  const rows = useMemo(() => {
    const byRow = new Map<string, Seat[]>()
    for (const s of seats) byRow.set(s.row ?? '', [...(byRow.get(s.row ?? '') ?? []), s])
    return [...byRow.entries()]
  }, [seats])
  const maxOffset = seatCurveOffset(0, seatsPerRow)

  return (
    <div className="mx-auto w-fit space-y-1">
      {rows.map(([row, rowSeats], r) => (
        <motion.div key={row} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: r * 0.04 }} className="flex items-start justify-center gap-1 sm:gap-2">
          <RowLabel label={row} paddingTop={maxOffset} />
          <div className="flex items-start gap-1 sm:gap-2">
            {rowSeats.map((s, i) => (
              <div key={s.id} style={{ marginTop: maxOffset - seatCurveOffset(i, seatsPerRow) }}>
                <SeatButton seat={s} selected={selectedIds.has(s.id)} onToggle={onToggle} size={SEAT_SIZE} />
              </div>
            ))}
          </div>
          <RowLabel label={row} paddingTop={maxOffset} />
        </motion.div>
      ))}
    </div>
  )
}

function RowLabel({ label, paddingTop }: { label: string; paddingTop: number }) {
  return (
    <span className="w-4 flex-none text-center text-xs font-medium text-ink-3" style={{ paddingTop }}>
      {label}
    </span>
  )
}
