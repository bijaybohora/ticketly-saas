import type { EventCategory, VenueLayout } from '@/api/types.ts'

/**
 * Form state. Every input is kept as the string the user typed, so half-typed numbers do not
 * jump around; `toCreateEventRequest` converts to the API shape once the form is valid.
 */
export interface SectionForm {
  key: string
  name: string
  rows: string
  seatsPerRow: string
  /** Optional. Empty = the server derives it from the name. */
  code: string
}

export interface TierForm {
  key: string
  name: string
  /** USD, e.g. "49.50". */
  price: string
  /** FLAT layouts only. */
  seats: string
  /** FLAT layouts only. Optional seat label prefix. */
  code: string
  /** AUDITORIUM and STADIUM layouts only. */
  sections: SectionForm[]
}

export interface EventFormState {
  /** Optional custom id. Empty = generated from the name. */
  id: string
  name: string
  venue: string
  /** `datetime-local` value, in the admin's own time zone. */
  startsAt: string
  category: EventCategory
  layout: VenueLayout
  tiers: TierForm[]
}

/** Error message per field path, e.g. "name", "tiers.0.price", "tiers.1.sections.0.rows". */
export type FormErrors = Record<string, string>

export const isSectioned = (layout: VenueLayout) => layout !== 'FLAT'
