/**
 * API contract between the React app and the backend (BFF).
 *
 * These DTOs are the single source of truth for the UI. The mock server in `./mock` returns
 * exactly these shapes, and the real Express backend must do the same, so swapping the mock
 * for HTTP (`VITE_API_MODE=http`) needs no component changes.
 *
 * Conventions:
 *  - Money is integer cents in USD (`priceCents`). The server prices everything; the client never
 *    sends a price or a total.
 *  - Timestamps are ISO-8601 strings in UTC.
 *  - Seat status is relative to the caller (identified by the `x-user-id` header), so the UI never
 *    sees other users' ids. An expired hold is reported as AVAILABLE.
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
  /** Best seats first: the order here becomes the tier sort order. */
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

/** The operations the UI needs. Implemented by the mock server and by the HTTP client. */
export interface TicketApi {
  /** GET /api/events */
  listEvents(): Promise<EventSummary[]>;
  /** GET /api/events/:eventId */
  getEvent(eventId: string): Promise<EventDetail>;
  /** GET /api/events/:eventId/sections/:sectionId/seats */
  getSeats(eventId: string, sectionId: string): Promise<SeatMap>;
  /** GET /api/events/:eventId/hold -> 404 when the caller has no active hold (mapped to null) */
  getHold(eventId: string): Promise<Hold | null>;
  /** POST /api/events/:eventId/hold */
  createHold(eventId: string, req: CreateHoldRequest): Promise<Hold>;
  /** DELETE /api/events/:eventId/hold */
  releaseHold(eventId: string): Promise<void>;
  /** POST /api/events/:eventId/hold/pay */
  payHold(eventId: string, req: PayRequest): Promise<Booking>;
  /** GET /api/bookings */
  listBookings(): Promise<Booking[]>;
  /** GET /api/bookings/:bookingId */
  getBooking(bookingId: string): Promise<Booking>;
  /** POST /api/admin/events (demo only, no auth) */
  createEvent(req: CreateEventRequest): Promise<EventDetail>;
}
