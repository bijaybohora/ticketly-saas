import type { EventDetail } from '@/api/types.ts'
import { Card } from '@/components/ui/Card.tsx'
import { focalPoint, getGeometry } from '@/domain/venue'
import { AvailabilityLegend } from './AvailabilityLegend.tsx'
import { MapSectionBlock } from './MapSectionBlock.tsx'
import { TierLegend } from './TierLegend.tsx'
import { VenueBackdrop } from './VenueBackdrop.tsx'

interface Props {
  event: EventDetail
  /** Selected seat count per section id. */
  selectedBySection: Map<string, number>
  onOpenSection: (sectionId: string) => void
}

/** Schematic of the whole venue. Each section is coloured by how full it is; tap one to pick seats. */
export function VenueMap({ event, selectedBySection, onOpenSection }: Props) {
  const geometry = getGeometry(event.layout)!
  return (
    <Card className="p-5 sm:p-8">
      <div>
        <h2 className="text-[22px] font-semibold tracking-tight">Choose a section</h2>
        <p className="mt-1 text-[15px] text-ink-2">Tap a section to pick your seats. Colour shows how fast it is filling.</p>
      </div>
      <svg viewBox={geometry.viewBox} className="mx-auto mt-4 w-full max-w-3xl" role="group" aria-label="Venue map">
        <VenueBackdrop layout={event.layout} label={focalPoint(event.category)} />
        {event.sections.map((s, i) => (
          <MapSectionBlock key={s.id} section={s} tier={event.tiers.find((t) => t.id === s.tierId)!} geometry={geometry} selectedCount={selectedBySection.get(s.id) ?? 0} index={i} onOpen={onOpenSection} />
        ))}
      </svg>
      <TierLegend tiers={event.tiers} />
      <AvailabilityLegend />
    </Card>
  )
}
