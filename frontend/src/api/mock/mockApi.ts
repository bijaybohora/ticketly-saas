import { ApiError } from '../errors.ts'
import { getCurrentUserId } from '../session.ts'
import type { TicketApi } from '../types.ts'
import { mockServer } from './mockServer.ts'

const MIN_LATENCY_MS = 120
const MAX_LATENCY_MS = 320

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** Every call is async and takes a little while, like a network round trip. */
async function call<T>(fn: () => T): Promise<T> {
  await sleep(MIN_LATENCY_MS + Math.random() * (MAX_LATENCY_MS - MIN_LATENCY_MS))
  return fn()
}

/** TicketApi backed by the in-browser mock server. The caller is the current mock user. */
export const mockApi: TicketApi = {
  listEvents: () => call(() => mockServer.listEvents()),
  getEvent: (eventId) => call(() => mockServer.getEvent(eventId)),
  getSeats: (eventId, sectionId) => call(() => mockServer.getSeats(getCurrentUserId(), eventId, sectionId)),
  getHold: (eventId) => call(() => mockServer.getHold(getCurrentUserId(), eventId)),
  createHold: (eventId, req) => call(() => mockServer.createHold(getCurrentUserId(), eventId, req)),
  releaseHold: (eventId) => call(() => mockServer.releaseHold(getCurrentUserId(), eventId)),
  payHold: (eventId, req) =>
    // Payment is the slowest step in real life, so make the spinner visible.
    sleep(700).then(() => call(() => mockServer.payHold(getCurrentUserId(), eventId, req))),
  listBookings: () => call(() => mockServer.listBookings(getCurrentUserId())),
  getBooking: (bookingId) => call(() => mockServer.getBooking(getCurrentUserId(), bookingId)),
  // The mock server only knows the fixture events. Building seats, sections and map shapes lives in the backend.
  createEvent: () =>
    call(() => {
      throw new ApiError(400, { code: 'VALIDATION_ERROR', message: 'Creating events needs the real backend. Remove VITE_API_MODE=mock.' })
    }),
}
