import { formatUsd } from '@/lib/format'

/** "General $45": one tier and its price, as a small pill. */
export function TierPriceChip({ name, priceCents }: { name: string; priceCents: number }) {
  return (
    <span className="rounded-full bg-white px-2.5 py-1 text-xs text-ink-2 ring-1 ring-hairline">
      {name} <span className="font-semibold text-ink">{formatUsd(priceCents)}</span>
    </span>
  )
}
