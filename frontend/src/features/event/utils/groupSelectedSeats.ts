import type { Tier } from '@/api/types.ts'
import type { SelectedSeat } from '@/state/selection.ts'

export interface SelectedSeatGroup {
  tierId: string
  tierName: string
  seats: SelectedSeat[]
  cents: number
}

/** Group selected seats by tier, cheapest-first as defined by each tier's `sortOrder`. */
export function groupSelectedSeats(tiers: Tier[], seats: SelectedSeat[]): SelectedSeatGroup[] {
  const order = new Map(tiers.map((t) => [t.id, t.sortOrder]))
  const by = new Map<string, SelectedSeatGroup & { order: number }>()
  for (const s of seats) {
    const g = by.get(s.tierId) ?? { tierId: s.tierId, tierName: s.tierName, seats: [], cents: 0, order: order.get(s.tierId) ?? 0 }
    g.seats.push(s)
    g.cents += s.priceCents
    by.set(s.tierId, g)
  }
  return [...by.values()].sort((a, b) => a.order - b.order).map(({ order: _order, ...group }) => group)
}
