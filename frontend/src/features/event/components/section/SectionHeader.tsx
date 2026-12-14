import type { Section, Tier } from '@/api/types.ts'
import { LevelBadge } from '@/components/domain/LevelBadge.tsx'
import { PriceTag } from '@/components/domain/PriceTag.tsx'
import type { AvailabilityLevel } from '@/domain/availability.ts'

/** Section name, availability, and the price per seat. */
export function SectionHeader({ section, tier, level }: { section: Section; tier: Tier; level: AvailabilityLevel }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="flex flex-wrap items-center gap-2 text-[26px] font-semibold tracking-tight">
          {section.name} <LevelBadge level={level} />
        </h2>
        <p className="mt-1 text-[15px] text-ink-2">
          {tier.name} · {section.seatsAvailable} of {section.seatsTotal} seats available
        </p>
      </div>
      <PriceTag cents={tier.priceCents} caption="per seat" className="text-right" />
    </div>
  )
}
