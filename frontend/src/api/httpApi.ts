import { setServerOffset } from './serverTime.ts'
import { ApiError } from './errors.ts'
import { getCurrentUserId } from './session.ts'
import type { ApiErrorBody, TicketApi } from './types.ts'

/** Base path of the backend. The Vite dev server proxies `/api` to the Express app (see vite.config.ts). */
const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api'

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        // Mock identity, no auth: the backend trusts this header.
        'x-user-id': getCurrentUserId(),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, { code: 'NETWORK_ERROR', message: 'Cannot reach the server. Check your connection.' })
  }

  const serverDate = Date.parse(res.headers.get('date') ?? '')
  if (!Number.isNaN(serverDate)) setServerOffset(serverDate + 500) // header has 1 s resolution: assume mid-second

  if (res.status === 204) return undefined as T
  const data: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const err = (data as { error?: ApiErrorBody } | null)?.error
    throw new ApiError(res.status, err ?? { code: 'INTERNAL_ERROR', message: `Request failed (${res.status}).` })
  }
  return data as T
}

/**
 * TicketApi over HTTP. Selected with VITE_API_MODE=http once the backend implements the contract.
 * Error responses are `{ "error": { "code", "message", "details?" } }`.
 */
export const httpApi: TicketApi = {
  listEvents: () => request('GET', '/events'),
  getEvent: (eventId) => request('GET', `/events/${eventId}`),
  getSeats: (eventId, sectionId) => request('GET', `/events/${eventId}/sections/${encodeURIComponent(sectionId)}/seats`),
  getHold: async (eventId) => {
    try {
      return await request('GET', `/events/${eventId}/hold`)
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null // no active hold
      throw e
    }
  },
  createHold: (eventId, req) => request('POST', `/events/${eventId}/hold`, req),
  releaseHold: (eventId) => request('DELETE', `/events/${eventId}/hold`),
  payHold: (eventId, req) => request('POST', `/events/${eventId}/hold/pay`, req),
  listBookings: () => request('GET', '/bookings'),
  getBooking: (bookingId) => request('GET', `/bookings/${bookingId}`),
  createEvent: (req) => request('POST', '/admin/events', req),
}
