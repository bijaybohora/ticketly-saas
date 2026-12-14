import type { Tier } from '@/api/types.ts'
import { TIER_TINTS } from '@/domain/availability.ts'
import { formatUsd } from '@/lib/format'

/** Key to the tier tints on the venue map, with each tier's price. */
export function TierLegend({ tiers }: { tiers: Tier[] }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
      {tiers.map((t) => (
        <span key={t.id} className="flex items-center gap-2 text-xs text-ink-2">
          <span className="h-4 w-4 rounded-[5px] ring-1 ring-black/10" style={{ background: TIER_TINTS[t.sortOrder % TIER_TINTS.length] }} />
          {t.name} <span className="font-semibold text-ink">{formatUsd(t.priceCents)}</span>
        </span>
      ))}
    </div>
  )
}
