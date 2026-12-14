import type { CreateEventRequest, CreateTierRequest } from '@/api/types.ts'
import { isSectioned, type EventFormState, type TierForm } from '../types.ts'
import { parseCount, parsePriceCents } from './parse.ts'

const optional = (value: string) => value.trim() || undefined

function toTier(tier: TierForm, sectioned: boolean): CreateTierRequest {
  const base = { name: tier.name.trim(), priceCents: parsePriceCents(tier.price)! }
  if (!sectioned) return { ...base, seats: parseCount(tier.seats)!, code: optional(tier.code) }
  return {
    ...base,
    sections: tier.sections.map((s) => ({
      name: s.name.trim(),
      rows: parseCount(s.rows)!,
      seatsPerRow: parseCount(s.seatsPerRow)!,
      code: optional(s.code),
    })),
  }
}

/**
 * Form -> API request. Call only after `validateEventForm` returned no errors.
 * Dollars become cents and the local date-time becomes an ISO string in UTC.
 */
export function toCreateEventRequest(form: EventFormState): CreateEventRequest {
  return {
    id: optional(form.id),
    name: form.name.trim(),
    venue: form.venue.trim(),
    startsAt: new Date(form.startsAt).toISOString(),
    category: form.category,
    layout: form.layout,
    tiers: form.tiers.map((t) => toTier(t, isSectioned(form.layout))),
  }
}
