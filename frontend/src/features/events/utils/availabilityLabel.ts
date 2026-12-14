import { AVAILABILITY_LABEL, type AvailabilityLevel } from '@/domain/availability.ts'

/** Text for the badge on an event tile, e.g. "12 seats left" or "Almost gone · 4 left". */
export function eventAvailabilityLabel(level: AvailabilityLevel, seatsAvailable: number): string {
  if (level === 'sold') return AVAILABILITY_LABEL.sold
  if (level === 'ok') return `${seatsAvailable} seats left`
  return `${AVAILABILITY_LABEL[level]} \u00b7 ${seatsAvailable} left`
}
