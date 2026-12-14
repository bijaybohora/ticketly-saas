import type { Hold } from '@/api/types.ts'

export interface HoldGroup {
  tierName: string
  labels: string[]
  cents: number
}

/** Collapse a hold's seats into one line per tier, in the order tiers first appear. */
export function groupHoldItems(hold: Hold): HoldGroup[] {
  const by = new Map<string, HoldGroup>()
  for (const i of hold.items) {
    const g = by.get(i.tierId) ?? { tierName: i.tierName, labels: [], cents: 0 }
    g.labels.push(i.label)
    g.cents += i.priceCents
    by.set(i.tierId, g)
  }
  return [...by.values()]
}
