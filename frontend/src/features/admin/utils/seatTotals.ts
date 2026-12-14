import { isSectioned, type EventFormState, type SectionForm, type TierForm } from '../types.ts'
import { parseCount } from './parse.ts'

export const sectionSeats = (s: SectionForm) => (parseCount(s.rows) ?? 0) * (parseCount(s.seatsPerRow) ?? 0)

/** Seats a tier will create, counting only what is valid so far. */
export function tierSeats(tier: TierForm, sectioned: boolean): number {
  return sectioned ? tier.sections.reduce((sum, s) => sum + sectionSeats(s), 0) : (parseCount(tier.seats) ?? 0)
}

export const eventSeats = (form: Pick<EventFormState, 'layout' | 'tiers'>) =>
  form.tiers.reduce((sum, t) => sum + tierSeats(t, isSectioned(form.layout)), 0)
