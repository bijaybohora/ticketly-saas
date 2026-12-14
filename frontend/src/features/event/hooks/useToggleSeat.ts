import type { EventDetail, Hold, Seat, Section } from '@/api/types.ts'
import { useToast } from '@/components/feedback'
import type { SeatSelection } from '@/state/selection.ts'

/** Returns a handler that ticks or unticks a seat, unless the user already holds seats. */
export function useToggleSeat(event: EventDetail, hold: Hold | null | undefined, selection: SeatSelection) {
  const toast = useToast()
  return (seat: Seat, section: Section) => {
    if (hold) {
      toast({ kind: 'info', title: 'You already have seats on hold', body: 'Check out or release them before picking others.' })
      return
    }
    const tier = event.tiers.find((t) => t.id === section.tierId)!
    selection.toggle({ id: seat.id, label: seat.label, sectionId: section.id, sectionName: section.name, tierId: tier.id, tierName: tier.name, priceCents: tier.priceCents })
  }
}
