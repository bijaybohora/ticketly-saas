import type { BookingLine } from '@/api/types.ts'
import { SeatTag } from '@/components/domain/SeatTag.tsx'
import { TierLineHeader } from '@/components/domain/TierLineHeader.tsx'

/** One tier on a booking: name, count, subtotal, and the seats. */
export function BookingLineItem({ line }: { line: BookingLine }) {
  return (
    <li>
      <TierLineHeader tierName={line.tierName} seatCount={line.seatLabels.length} cents={line.subtotalCents} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {line.seatLabels.map((s) => (
          <SeatTag key={s}>{s}</SeatTag>
        ))}
      </div>
    </li>
  )
}
