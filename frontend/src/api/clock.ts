import { API_MODE } from './client.ts'
import { mockServer } from './mock/mockServer.ts'
import { getServerOffset } from './serverTime.ts'

/**
 * "Now" as the backend sees it, so hold countdowns match the server's expiry even when the
 * browser clock is off. In mock mode this includes the demo fast-forward offset.
 */
export const serverNow = (): number => (API_MODE === 'mock' ? mockServer.now() : Date.now() + getServerOffset())
