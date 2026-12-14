import { formatUsd } from '@/lib/format'

/** "General × 3 .......... $120": the heading row of one tier's line item. */
export function TierLineHeader({ tierName, seatCount, cents }: { tierName: string; seatCount: number; cents: number }) {
  return (
    <div className="flex items-center justify-between text-[15px]">
      <span className="font-semibold">
        {tierName} <span className="font-normal text-ink-3">× {seatCount}</span>
      </span>
      <span className="font-semibold">{formatUsd(cents)}</span>
    </div>
  )
}
