/**
 * In-browser stand-in for the backend. It owns the "database" and applies the same business
 * rules the Express + Postgres backend must apply, so the UI is built against real behaviour:
 *
 *  - The seat row is the lock: status + heldBy + holdExpiresAt (no separate hold table).
 *  - A hold is all-or-nothing and atomic. Here that is one synchronous function; in Postgres it is
 *    one conditional UPDATE (see `createHold`).
 *  - Expiry is lazy: an expired hold is treated as available, with no timer or cron.
 *  - The server prices everything from tier prices. Requests never carry a price.
 *  - Payment is idempotent per (user, key), and a failed payment releases the seats.
 *
 * Every exported function maps 1:1 to a future Express route handler (see TicketApi in ../types.ts).
 * State is persisted to localStorage so a reload keeps the demo state; `mockControls.reset()` clears it.
 */
import { ApiError } from '../errors.ts'
import type {
  Booking,
  BookingLine,
  CreateHoldRequest,
  EventDetail,
  EventSummary,
  Hold,
  HoldItem,
  PayRequest,
  Seat,
  SeatMap,
  SeatStatus,
  Section,
  SectionShape,
  Tier,
  VenueLayout,
  EventCategory,
} from '../types.ts'
import {
  EVENT_FIXTURES,
  FREE_SEATS_PER_TIER,
  HOLD_DURATION_MS,
  type EventFixture,
  type TierFixture,
} from './fixtures.ts'

const STORAGE_KEY = 'ticketly-mock-db-v1'
/** Pretend second user used by the "a rival grabs a seat" demo control. */
const RIVAL_USER = 'rival'
const RANDOM_PAYMENT_FAILURE_RATE = 0.1

/* ============================== static catalog ============================== */

interface EventRow {
  id: string
  name: string
  venue: string
  startsAt: string
  category: EventCategory
  layout: VenueLayout
  tierIds: string[]
}
interface TierRow {
  id: string
  eventId: string
  name: string
  priceCents: number
  sortOrder: number
  sectionIds: string[]
}
interface SectionRow {
  id: string
  eventId: string
  tierId: string
  code: string
  name: string
  rows: number | null
  seatsPerRow: number | null
  shape: SectionShape | null
  /** Seat ids in row-major order. */
  seatIds: string[]
}
interface SeatRow {
  id: string
  eventId: string
  tierId: string
  sectionId: string
  label: string
  row: string | null
  number: number
  status: 'AVAILABLE' | 'HELD' | 'BOOKED'
  heldBy: string | null
  /** Epoch ms. */
  holdExpiresAt: number | null
}

const rowLetter = (i: number) => String.fromCharCode(65 + i)

const events = new Map<string, EventRow>()
const tiers = new Map<string, TierRow>()
const sections = new Map<string, SectionRow>()
/** Initial seat state; also the shape persisted to localStorage. */
function buildInitialSeats(): Record<string, SeatRow> {
  const seats: Record<string, SeatRow> = {}
  for (const ev of EVENT_FIXTURES) {
    for (const tier of ev.tiers) {
      const free = freeSeatIds(tier, ev)
      for (const sec of tierSections(tier)) {
        const row = sections.get(sec.id)!
        row.seatIds.forEach((id, i) => {
          const r = row.rows === null ? null : rowLetter(Math.floor(i / row.seatsPerRow!))
          const n = row.rows === null ? i + 1 : (i % row.seatsPerRow!) + 1
          seats[id] = {
            id,
            eventId: ev.id,
            tierId: tier.id,
            sectionId: row.id,
            label: r ? `${row.code}-${r}${n}` : `${tier.code}-${String(n).padStart(2, '0')}`,
            row: r,
            number: n,
            status: !ev.soldOut && free.has(id) ? 'AVAILABLE' : 'BOOKED',
            heldBy: null,
            holdExpiresAt: null,
          }
        })
      }
    }
  }
  return seats
}

/** A FLAT tier is one implicit section covering the whole tier. */
function tierSections(tier: TierFixture) {
  return tier.sections
    ? tier.sections.map((s) => ({ id: `${tier.id}:${s.code}` }))
    : [{ id: `${tier.id}:ALL` }]
}

function buildCatalog() {
  const dayMs = 24 * 60 * 60 * 1000
  for (const ev of EVENT_FIXTURES) {
    const startsAt = new Date(Date.now() + ev.daysFromNow * dayMs)
    startsAt.setHours(19, 30, 0, 0)
    events.set(ev.id, {
      id: ev.id,
      name: ev.name,
      venue: ev.venue,
      startsAt: startsAt.toISOString(),
      category: ev.category,
      layout: ev.layout,
      tierIds: ev.tiers.map((t) => t.id),
    })
    ev.tiers.forEach((tier, sortOrder) => {
      const sectionIds: string[] = []
      if (tier.sections) {
        for (const s of tier.sections) {
          const id = `${tier.id}:${s.code}`
          sectionIds.push(id)
          const seatIds: string[] = []
          for (let r = 0; r < s.rows; r++)
            for (let n = 1; n <= s.seatsPerRow; n++) seatIds.push(`${id}:${rowLetter(r)}${n}`)
          sections.set(id, {
            id,
            eventId: ev.id,
            tierId: tier.id,
            code: s.code,
            name: s.name,
            rows: s.rows,
            seatsPerRow: s.seatsPerRow,
            shape: { innerRadius: tier.ring![0], outerRadius: tier.ring![1], ...s.shape },
            seatIds,
          })
        }
      } else {
        const id = `${tier.id}:ALL`
        sectionIds.push(id)
        sections.set(id, {
          id,
          eventId: ev.id,
          tierId: tier.id,
          code: tier.code,
          name: tier.name,
          rows: null,
          seatsPerRow: null,
          shape: null,
          seatIds: Array.from({ length: tier.seats! }, (_, i) => `${tier.id}:${i + 1}`),
        })
      }
      tiers.set(tier.id, {
        id: tier.id,
        eventId: ev.id,
        name: tier.name,
        priceCents: tier.priceCents,
        sortOrder,
        sectionIds,
      })
    })
  }
}

/**
 * The seats that start AVAILABLE in a tier. For sectioned tiers they are spread across sections
 * (one each, round robin) so the venue map shows availability in several places.
 */
function freeSeatIds(tier: TierFixture, ev: EventFixture): Set<string> {
  const free = new Set<string>()
  if (ev.soldOut) return free
  const secs = tierSections(tier).map((s) => sections.get(s.id)!)
  for (let j = 0; j < FREE_SEATS_PER_TIER; j++) {
    const sec = secs[j % secs.length]
    if (sec.rows === null) {
      free.add(sec.seatIds[j])
      continue
    }
    const row = Math.min(1 + Math.floor(j / secs.length), sec.rows - 1)
    let col = Math.floor(sec.seatsPerRow! / 2)
    let id = sec.seatIds[row * sec.seatsPerRow! + (col % sec.seatsPerRow!)]
    while (free.has(id)) id = sec.seatIds[row * sec.seatsPerRow! + (++col % sec.seatsPerRow!)]
    free.add(id)
  }
  return free
}

buildCatalog()

/* ============================== dynamic state ============================== */

interface BookingRecord extends Booking {
  userId: string
  seatIds: string[]
}
interface Db {
  seats: Record<string, SeatRow>
  bookings: BookingRecord[]
  /** `${userId}:${idempotencyKey}` -> booking id */
  idempotency: Record<string, string>
  /** Added to Date.now() so demos can fast-forward past the 3 minute hold. */
  clockOffsetMs: number
  failNextPayment: boolean
}

function freshDb(): Db {
  return { seats: buildInitialSeats(), bookings: [], idempotency: {}, clockOffsetMs: 0, failNextPayment: false }
}

function loadDb(): Db {
  try {
    if (typeof localStorage === 'undefined') return freshDb()
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return freshDb()
    const parsed = JSON.parse(raw) as Db
    // Discard saved state if the catalog changed shape (every seat id must still exist).
    const ok = [...sections.values()].every((s) => s.seatIds.every((id) => parsed.seats?.[id]))
    return ok ? parsed : freshDb()
  } catch {
    return freshDb()
  }
}

let db: Db = loadDb()

function persist() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    /* storage full or unavailable: demo state just will not survive a reload */
  }
}

/* ============================== helpers ============================== */

const now = () => Date.now() + db.clockOffsetMs

const isLiveHold = (s: SeatRow) => s.status === 'HELD' && s.holdExpiresAt !== null && s.holdExpiresAt > now()
/** Lazy expiry: an expired hold counts as available. */
const isAvailable = (s: SeatRow) => s.status === 'AVAILABLE' || (s.status === 'HELD' && !isLiveHold(s))

function statusFor(s: SeatRow, userId: string): SeatStatus {
  if (s.status === 'BOOKED') return 'BOOKED'
  if (isLiveHold(s)) return s.heldBy === userId ? 'HELD_BY_ME' : 'HELD_BY_OTHER'
  return 'AVAILABLE'
}

const countAvailable = (seatIds: string[]) => seatIds.filter((id) => isAvailable(db.seats[id])).length

function mustEvent(eventId: string): EventRow {
  const ev = events.get(eventId)
  if (!ev) throw new ApiError(404, { code: 'EVENT_NOT_FOUND', message: 'Event not found.' })
  return ev
}

function tierSeatIds(tier: TierRow): string[] {
  return tier.sectionIds.flatMap((id) => sections.get(id)!.seatIds)
}

function toTier(t: TierRow): Tier {
  const ids = tierSeatIds(t)
  return { id: t.id, name: t.name, priceCents: t.priceCents, sortOrder: t.sortOrder, seatsAvailable: countAvailable(ids), seatsTotal: ids.length }
}

function toSummary(ev: EventRow): EventSummary {
  const evTiers = ev.tierIds.map((id) => toTier(tiers.get(id)!))
  return {
    id: ev.id,
    name: ev.name,
    venue: ev.venue,
    startsAt: ev.startsAt,
    category: ev.category,
    layout: ev.layout,
    fromPriceCents: Math.min(...evTiers.map((t) => t.priceCents)),
    tiers: evTiers,
    seatsAvailable: evTiers.reduce((a, t) => a + t.seatsAvailable, 0),
    seatsTotal: evTiers.reduce((a, t) => a + t.seatsTotal, 0),
  }
}

function toSection(s: SectionRow): Section {
  return {
    id: s.id,
    tierId: s.tierId,
    code: s.code,
    name: s.name,
    rows: s.rows,
    seatsPerRow: s.seatsPerRow,
    shape: s.shape,
    seatsAvailable: countAvailable(s.seatIds),
    seatsTotal: s.seatIds.length,
  }
}

/** Seats this user currently holds (and the hold has not expired) for an event. */
const liveHoldSeats = (eventId: string, userId: string) =>
  Object.values(db.seats).filter((s) => s.eventId === eventId && s.heldBy === userId && isLiveHold(s))

function buildHold(eventId: string, seats: SeatRow[]): Hold {
  // The server prices every seat from its tier. Totals never come from the client.
  const items: HoldItem[] = seats
    .map((s) => {
      const tier = tiers.get(s.tierId)!
      return { seatId: s.id, label: s.label, sectionName: sections.get(s.sectionId)!.name, tierId: tier.id, tierName: tier.name, priceCents: tier.priceCents, order: tier.sortOrder }
    })
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, undefined, { numeric: true }))
    .map(({ order: _order, ...item }) => item)
  return {
    eventId,
    expiresAt: new Date(Math.min(...seats.map((s) => s.holdExpiresAt!))).toISOString(),
    items,
    totalCents: items.reduce((a, i) => a + i.priceCents, 0),
  }
}

function release(seats: SeatRow[]) {
  for (const s of seats) {
    s.status = 'AVAILABLE'
    s.heldBy = null
    s.holdExpiresAt = null
  }
}

/** DTOs must not share references with internal state (the real API serialises to JSON). */
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

/* ============================== API (maps to Express routes) ============================== */

export const mockServer = {
  /** Mock server clock in epoch ms (includes the demo fast-forward offset). */
  now: (): number => now(),

  /** GET /api/events. SQL: one GROUP BY over Seat joined to Tier, counting AVAILABLE or expired-HELD. */
  listEvents(): EventSummary[] {
    return clone([...events.values()].map(toSummary))
  },

  /** GET /api/events/:eventId. Venue map with live counts per section. */
  getEvent(eventId: string): EventDetail {
    const ev = mustEvent(eventId)
    const secs = ev.tierIds.flatMap((tid) => tiers.get(tid)!.sectionIds).map((id) => toSection(sections.get(id)!))
    return clone({ ...toSummary(ev), sections: secs })
  },

  /** GET /api/events/:eventId/sections/:sectionId/seats. Status is relative to the caller. */
  getSeats(userId: string, eventId: string, sectionId: string): SeatMap {
    mustEvent(eventId)
    const sec = sections.get(sectionId)
    if (!sec || sec.eventId !== eventId) throw new ApiError(404, { code: 'SECTION_NOT_FOUND', message: 'Section not found.' })
    const seats: Seat[] = sec.seatIds.map((id) => {
      const s = db.seats[id]
      return { id: s.id, label: s.label, sectionId: s.sectionId, row: s.row, number: s.number, status: statusFor(s, userId) }
    })
    return clone({ eventId, sectionId, seats, asOf: new Date(now()).toISOString() })
  },

  /** GET /api/events/:eventId/hold. */
  getHold(userId: string, eventId: string): Hold | null {
    mustEvent(eventId)
    const seats = liveHoldSeats(eventId, userId)
    return seats.length ? clone(buildHold(eventId, seats)) : null
  },

  /**
   * POST /api/events/:eventId/hold. All-or-nothing seat hold.
   *
   * Postgres equivalent (single statement, so the row locks make concurrent callers queue up and
   * exactly one wins each seat; ids are sorted first so multi-seat holds cannot deadlock):
   *
   *   UPDATE "Seat" SET status='HELD', "heldBy"=$user, "holdExpiresAt"=now()+interval '3 minutes'
   *   WHERE id = ANY($ids) AND "eventId"=$event
   *     AND (status='AVAILABLE' OR (status='HELD' AND "holdExpiresAt" < now()))
   *   RETURNING id;   -- fewer rows than requested => ROLLBACK and answer 409
   */
  createHold(userId: string, eventId: string, req: CreateHoldRequest): Hold {
    mustEvent(eventId)
    const ids = [...new Set(req?.seatIds ?? [])].sort()
    if (ids.length === 0) throw new ApiError(400, { code: 'VALIDATION_ERROR', message: 'Select at least one seat.' })
    const seats = ids.map((id) => db.seats[id])
    if (seats.some((s) => !s || s.eventId !== eventId))
      throw new ApiError(400, { code: 'VALIDATION_ERROR', message: 'One or more seats do not belong to this event.' })
    if (liveHoldSeats(eventId, userId).length)
      throw new ApiError(409, { code: 'HOLD_EXISTS', message: 'You already have seats on hold for this event.' })

    const taken = seats.filter((s) => !isAvailable(s))
    if (taken.length)
      throw new ApiError(409, {
        code: 'SEATS_UNAVAILABLE',
        message: `${taken.length === 1 ? 'A seat was' : `${taken.length} seats were`} just taken. Your hold was not created.`,
        details: { unavailableSeatIds: taken.map((s) => s.id) },
      })

    const expiresAt = now() + HOLD_DURATION_MS
    for (const s of seats) {
      s.status = 'HELD'
      s.heldBy = userId
      s.holdExpiresAt = expiresAt
    }
    persist()
    return clone(buildHold(eventId, seats))
  },

  /** DELETE /api/events/:eventId/hold. Idempotent: releasing nothing is fine. */
  releaseHold(userId: string, eventId: string): void {
    mustEvent(eventId)
    release(Object.values(db.seats).filter((s) => s.eventId === eventId && s.heldBy === userId && s.status === 'HELD'))
    persist()
  },

  /**
   * POST /api/events/:eventId/hold/pay. Idempotent per (user, key).
   *
   * Postgres equivalent, in one transaction after the (simulated) payment succeeds:
   *   UPDATE "Seat" SET status='BOOKED'
   *   WHERE id = ANY($heldIds) AND status='HELD' AND "heldBy"=$user AND "holdExpiresAt" > now();
   *   -- fewer rows than held => 410 HOLD_EXPIRED, then INSERT Booking + BookingSeat (price snapshot).
   *   The unique (userId, idempotencyKey) on Booking makes a replay return the first booking.
   */
  payHold(userId: string, eventId: string, req: PayRequest): Booking {
    const ev = mustEvent(eventId)
    if (!req?.idempotencyKey) throw new ApiError(400, { code: 'VALIDATION_ERROR', message: 'idempotencyKey is required.' })

    const existingId = db.idempotency[`${userId}:${req.idempotencyKey}`]
    if (existingId) return clone(toBooking(db.bookings.find((b) => b.id === existingId)!))

    const seats = liveHoldSeats(eventId, userId)
    if (!seats.length) throw new ApiError(410, { code: 'HOLD_EXPIRED', message: 'Your hold expired. Please select seats again.' })

    const fail = req.simulateFailure || db.failNextPayment || Math.random() < RANDOM_PAYMENT_FAILURE_RATE
    db.failNextPayment = false
    if (fail) {
      release(seats)
      persist()
      throw new ApiError(402, { code: 'PAYMENT_FAILED', message: 'Payment failed. Your seats were released.' })
    }

    const hold = buildHold(eventId, seats)
    const lines = new Map<string, BookingLine>()
    for (const item of hold.items) {
      const line = lines.get(item.tierId) ?? { tierName: item.tierName, seatLabels: [], subtotalCents: 0 }
      line.seatLabels.push(item.label)
      line.subtotalCents += item.priceCents
      lines.set(item.tierId, line)
    }
    for (const s of seats) {
      s.status = 'BOOKED'
      s.holdExpiresAt = null
    }
    const booking: BookingRecord = {
      id: `BK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      userId,
      seatIds: seats.map((s) => s.id),
      eventId,
      eventName: ev.name,
      venue: ev.venue,
      startsAt: ev.startsAt,
      createdAt: new Date(now()).toISOString(),
      totalCents: hold.totalCents,
      lines: [...lines.values()],
    }
    db.bookings.push(booking)
    db.idempotency[`${userId}:${req.idempotencyKey}`] = booking.id
    persist()
    return clone(toBooking(booking))
  },

  /** GET /api/bookings. The caller's bookings, newest first. */
  listBookings(userId: string): Booking[] {
    return clone(db.bookings.filter((b) => b.userId === userId).reverse().map(toBooking))
  },

  /** GET /api/bookings/:bookingId. */
  getBooking(userId: string, bookingId: string): Booking {
    const b = db.bookings.find((x) => x.id === bookingId && x.userId === userId)
    if (!b) throw new ApiError(404, { code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' })
    return clone(toBooking(b))
  },
}

function toBooking({ userId: _u, seatIds: _s, ...booking }: BookingRecord): Booking {
  return booking
}

/* ============================== demo controls (mock only) ============================== */

/** Hooks for the demo tools panel. They only exist in the mock; the real backend has no equivalent. */
export const mockControls = {
  reset(): void {
    db = freshDb()
    persist()
  },

  /** Move the mock clock forward, e.g. past the 3 minute hold. */
  fastForward(ms: number): void {
    db.clockOffsetMs += ms
    persist()
  },

  /** Make the next payment fail. */
  failNextPayment(on: boolean): void {
    db.failNextPayment = on
    persist()
  },

  /** Another user grabs a seat the caller was looking at (to demo the "just taken" flow). */
  rivalGrab(seatId: string): boolean {
    const s = db.seats[seatId]
    if (!s || !isAvailable(s)) return false
    s.status = 'HELD'
    s.heldBy = RIVAL_USER
    s.holdExpiresAt = now() + HOLD_DURATION_MS
    persist()
    return true
  },

  /** Make an event look plenty / filling fast / almost gone / sold out (or back to the default). */
  setDemand(eventId: string, kind: 'plenty' | 'filling' | 'almost' | 'sold' | 'default'): void {
    mustEvent(eventId)
    const base = { plenty: 0.7, filling: 0.25, almost: 0.06, sold: 0, default: 0 }[kind]
    const fresh = kind === 'default' ? buildInitialSeats() : null
    for (const tierId of events.get(eventId)!.tierIds) {
      tiers.get(tierId)!.sectionIds.forEach((secId, i) => {
        const mult = 0.35 + hash01(`${tierId}:${i}`) * 1.3 // each section fills at its own pace
        for (const id of sections.get(secId)!.seatIds) {
          const s = db.seats[id]
          if (isLiveHold(s)) continue // live holds stay
          if (s.status === 'BOOKED' && s.heldBy) continue // keep purchases made in this session
          if (fresh) {
            db.seats[id] = fresh[id]
            continue
          }
          s.status = hash01(id) < Math.min(1, base * mult) ? 'AVAILABLE' : 'BOOKED'
          s.heldBy = null
          s.holdExpiresAt = null
        }
      })
    }
    persist()
  },
}

function hash01(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967296
}
