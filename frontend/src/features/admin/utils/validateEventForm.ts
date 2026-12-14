import { isSectioned, type EventFormState, type FormErrors } from '../types.ts'
import { LIMITS } from './limits.ts'
import { parseCount, parsePriceCents } from './parse.ts'
import { eventSeats } from './seatTotals.ts'

const CODE = /^[A-Za-z0-9]{1,6}$/
const EVENT_ID = /^[a-z0-9][a-z0-9-]{1,47}$/

function checkCount(errors: FormErrors, path: string, label: string, value: string, max: number) {
  const n = parseCount(value)
  if (n === null) errors[path] = `${label} must be a whole number.`
  else if (n < 1) errors[path] = `${label} must be at least 1.`
  else if (n > max) errors[path] = `${label} can be at most ${max}.`
}

/** Same rules as the backend, so most mistakes show up before the request is sent. */
export function validateEventForm(form: EventFormState, now = Date.now()): FormErrors {
  const errors: FormErrors = {}
  const sectioned = isSectioned(form.layout)

  if (!form.name.trim()) errors.name = 'Name is required.'
  else if (form.name.trim().length > 120) errors.name = 'Name is too long (max 120 characters).'
  if (!form.venue.trim()) errors.venue = 'Venue is required.'
  else if (form.venue.trim().length > 120) errors.venue = 'Venue is too long (max 120 characters).'

  if (!form.startsAt) errors.startsAt = 'Pick a start date and time.'
  else if (Number.isNaN(new Date(form.startsAt).getTime())) errors.startsAt = 'Start time must be a valid date and time.'
  else if (new Date(form.startsAt).getTime() <= now) errors.startsAt = 'Start time must be in the future.'

  if (form.id.trim() && !EVENT_ID.test(form.id.trim())) errors.id = 'Use 2 to 48 lowercase letters, digits or dashes.'

  if (form.tiers.length === 0) errors.tiers = 'Add at least one tier.'
  if (form.tiers.length > LIMITS.maxTiers) errors.tiers = `An event can have at most ${LIMITS.maxTiers} tiers.`

  const tierNames = new Set<string>()
  const codes = new Map<string, string>() // upper-case code -> path that claimed it first
  const claimCode = (path: string, value: string) => {
    if (!value.trim()) return
    const c = value.trim()
    if (!CODE.test(c)) errors[path] = 'Use 1 to 6 letters or digits.'
    else if (codes.has(c.toUpperCase())) errors[path] = `Code "${c.toUpperCase()}" is already used in this event.`
    else codes.set(c.toUpperCase(), path)
  }

  form.tiers.forEach((tier, i) => {
    const p = `tiers.${i}`
    const name = tier.name.trim()
    if (!name) errors[`${p}.name`] = 'Tier name is required.'
    else if (name.length > 60) errors[`${p}.name`] = 'Tier name is too long (max 60 characters).'
    else if (tierNames.has(name.toLowerCase())) errors[`${p}.name`] = `Tier name "${name}" is used twice.`
    tierNames.add(name.toLowerCase())

    const cents = parsePriceCents(tier.price)
    if (cents === null) errors[`${p}.price`] = 'Enter a price in USD, like 49.50.'
    else if (cents < 1) errors[`${p}.price`] = 'Price must be more than $0.'
    else if (cents > LIMITS.maxPriceCents) errors[`${p}.price`] = 'Price is too high (max $1,000,000).'

    if (!sectioned) {
      checkCount(errors, `${p}.seats`, 'Seats', tier.seats, LIMITS.maxFlatSeats)
      claimCode(`${p}.code`, tier.code)
      return
    }

    if (tier.sections.length === 0) errors[`${p}.sections`] = 'Add at least one section.'
    if (tier.sections.length > LIMITS.maxSectionsPerTier) errors[`${p}.sections`] = `A tier can have at most ${LIMITS.maxSectionsPerTier} sections.`
    tier.sections.forEach((s, k) => {
      const sp = `${p}.sections.${k}`
      if (!s.name.trim()) errors[`${sp}.name`] = 'Section name is required.'
      else if (s.name.trim().length > 60) errors[`${sp}.name`] = 'Section name is too long (max 60 characters).'
      checkCount(errors, `${sp}.rows`, 'Rows', s.rows, LIMITS.maxRows)
      checkCount(errors, `${sp}.seatsPerRow`, 'Seats per row', s.seatsPerRow, LIMITS.maxSeatsPerRow)
      claimCode(`${sp}.code`, s.code)
    })
  })

  const total = eventSeats(form)
  if (total > LIMITS.maxSeatsPerEvent) errors.tiers = `An event can have at most ${LIMITS.maxSeatsPerEvent} seats (this one has ${total}).`
  return errors
}
