import { TotalRow } from '@/components/domain/TotalRow.tsx'
import { VenueDateLine } from '@/components/domain/VenueDateLine.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { Eyebrow } from '@/components/ui/Eyebrow.tsx'
import type { HoldGroup } from '../utils/groupHoldItems.ts'
import { OrderReviewItem } from './OrderReviewItem.tsx'

interface Props {
  eventName?: string
  venue?: string
  startsAt?: string
  groups: HoldGroup[]
  totalCents: number
}

/** The order being paid for: event, seats by tier, and the total. */
export function OrderReview({ eventName, venue, startsAt, groups, totalCents }: Props) {
  return (
    <Card as="section" className="p-6 sm:p-8">
      <Eyebrow>{eventName ?? ' '}</Eyebrow>
      <VenueDateLine venue={venue} startsAt={startsAt} className="mt-1 text-[15px] text-ink-2" />
      <ul className="mt-6 space-y-3">
        {groups.map((g) => (
          <OrderReviewItem key={g.tierName} group={g} />
        ))}
      </ul>
      <TotalRow label="Total (USD)" cents={totalCents} className="mt-6 border-line" />
    </Card>
  )
}
