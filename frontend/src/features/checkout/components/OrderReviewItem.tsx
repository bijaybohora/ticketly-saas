import { TierLineHeader } from '@/components/domain/TierLineHeader.tsx'
import type { HoldGroup } from '../utils/groupHoldItems.ts'

/** One tier of the held order: name, count, price, and the seat labels. */
export function OrderReviewItem({ group }: { group: HoldGroup }) {
  return (
    <li className="rounded-2xl bg-white p-4">
      <TierLineHeader tierName={group.tierName} seatCount={group.labels.length} cents={group.cents} />
      <p className="mt-1.5 text-sm text-ink-2">{group.labels.join(', ')}</p>
    </li>
  )
}
