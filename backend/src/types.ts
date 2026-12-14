/**
 * DTOs returned by the API. This is a copy of `frontend/src/api/types.ts` (the contract the React
 * app is built against); the two packages are separate, so keep them in sync.
 */

/* ---------- catalog ---------- */

/** Venue shape, chosen when an event is created. Drives which seat map the UI renders. */
export type VenueLayout = 'FLAT' | 'AUDITORIUM' | 'STADIUM';

/** Used by the UI to pick an icon and banner colours. */
export type EventCategory = 'CONCERT' | 'SPORTS' | 'THEATRE';

export interface Availability {
  seatsAvailable: number;
  seatsTotal: number;
}

export interface Tier extends Availability {
  id: string;
  name: string;
  priceCents: number;
  /** Best seats first (0 = closest to the stage or pitch). */
  sortOrder: number;
}

export interface EventSummary extends Availability {
  id: string;
  name: string;
  venue: string;
  startsAt: string;
  category: EventCategory;
  layout: VenueLayout;
  /** Lowest tier price, for "From $X" on cards. */
  fromPriceCents: number;
  tiers: Tier[];
}

/**
 * Where a section sits on the venue overview map (AUDITORIUM and STADIUM only).
 * Radii are distances from the stage or pitch centre; angles are degrees (0 = east, 90 = south).
 */
export interface SectionShape {
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
}

export interface Section extends Availability {
  id: string;
  tierId: string;
  /** Short code shown on the map, e.g. "OC" or "LN". */
  code: string;
  name: string;
  /** Row/seat grid size. Null for FLAT layouts, which render one plain grid per tier. */
  rows: number | null;
  seatsPerRow: number | null;
  /** Null for FLAT layouts. */
  shape: SectionShape | null;
}

/** Venue map: summary plus sections with live counts (no per-seat data, so it stays small). */
export interface EventDetail extends EventSummary {
  sections: Section[];
}

/* ---------- seats ---------- */

/**
 * AVAILABLE      can be selected
 * HELD_BY_ME     the caller has it on hold (3 minute timer)
 * HELD_BY_OTHER  someone else holds it
 * BOOKED         sold
 */
export type SeatStatus = 'AVAILABLE' | 'HELD_BY_ME' | 'HELD_BY_OTHER' | 'BOOKED';

export interface Seat {
  id: string;
  /** Human label, e.g. "OC-B5". */
  label: string;
  sectionId: string;
  /** Row letter, null for FLAT layouts. */
  row: string | null;
  number: number;
  status: SeatStatus;
}

/** Seats of one section, ordered row by row. Polled every few seconds while a section is open. */
export interface SeatMap {
  eventId: string;
  sectionId: string;
  seats: Seat[];
  asOf: string;
}

/* ---------- hold, payment, bookings ---------- */

export interface CreateHoldRequest {
  seatIds: string[];
}

export interface HoldItem {
  seatId: string;
  label: string;
  sectionName: string;
  tierId: string;
  tierName: string;
  priceCents: number;
}

/**
 * A caller has at most one active hold per event: the seats they currently hold there.
 * `totalCents` is calculated by the server from tier prices.
 */
export interface Hold {
  eventId: string;
  expiresAt: string;
  items: HoldItem[];
  totalCents: number;
}

export interface PayRequest {
  /** Generated once per checkout attempt, so retries and double clicks create one booking. */
  idempotencyKey: string;
  /** Demo only: force the simulated payment to fail. Otherwise about 10% fail at random. */
  simulateFailure?: boolean;
}

export interface BookingLine {
  tierName: string;
  seatLabels: string[];
  subtotalCents: number;
}

export interface Booking {
  id: string;
  eventId: string;
  eventName: string;
  venue: string;
  startsAt: string;
  createdAt: string;
  totalCents: number;
  lines: BookingLine[];
}

/* ---------- admin ---------- */

export interface CreateSectionRequest {
  name: string;
  rows: number;
  seatsPerRow: number;
  /** Optional short map label, unique per event. Default: initials of the name. */
  code?: string;
}

export interface CreateTierRequest {
  name: string;
  priceCents: number;
  /** FLAT layouts: size of the one plain seat grid. */
  seats?: number;
  /** AUDITORIUM / STADIUM layouts: at least one section. */
  sections?: CreateSectionRequest[];
  /** Optional seat label prefix for FLAT tiers ("VIP" -> VIP-01). Default: derived from the name. */
  code?: string;
}

export interface CreateEventRequest {
  name: string;
  venue: string;
  /** ISO 8601, must be in the future. */
  startsAt: string;
  category: EventCategory;
  layout: VenueLayout;
  /** Best seats first: the order here becomes Tier.sortOrder. */
  tiers: CreateTierRequest[];
  /** Optional URL-safe id. Default: slug of the name plus a short random suffix. */
  id?: string;
}

/* ---------- errors ---------- */

/**
 * Error codes the UI handles explicitly.
 *   400 VALIDATION_ERROR      bad request (empty seat list, unknown seat, seat from another event)
 *   404 EVENT_NOT_FOUND / BOOKING_NOT_FOUND / SECTION_NOT_FOUND
 *   409 SEATS_UNAVAILABLE     someone else got a seat first; `details.unavailableSeatIds` lists them
 *   409 HOLD_EXISTS           the caller already holds seats for this event
 *   410 HOLD_EXPIRED          the 3 minute hold ran out before payment
 *   402 PAYMENT_FAILED        seats were released
 *   409 EVENT_EXISTS          admin: an event with this id already exists
 */
export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'HOLD_NOT_FOUND'
  | 'EVENT_NOT_FOUND'
  | 'SECTION_NOT_FOUND'
  | 'BOOKING_NOT_FOUND'
  | 'SEATS_UNAVAILABLE'
  | 'HOLD_EXISTS'
  | 'HOLD_EXPIRED'
  | 'EVENT_EXISTS'
  | 'PAYMENT_FAILED'
  | 'NETWORK_ERROR'
  | 'INTERNAL_ERROR';

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  details?: { unavailableSeatIds?: string[] };
}
