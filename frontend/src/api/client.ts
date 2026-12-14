import { httpApi } from './httpApi.ts'
import { mockApi } from './mock/mockApi.ts'
import type { TicketApi } from './types.ts'

/** `http` (default): the real backend (Express + Postgres). `mock`: in-browser mock server, set VITE_API_MODE=mock in .env. */
export const API_MODE: 'mock' | 'http' = import.meta.env.VITE_API_MODE === 'mock' ? 'mock' : 'http'

/** The one API object components use (through the hooks in ./hooks.ts). */
export const api: TicketApi = API_MODE === 'http' ? httpApi : mockApi
