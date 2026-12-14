import type { ApiErrorBody, ApiErrorCode } from './types.ts'

/** Error thrown by every TicketApi implementation (mock or HTTP), so UI code handles one type. */
export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  readonly details?: ApiErrorBody['details']

  constructor(status: number, body: ApiErrorBody) {
    super(body.message)
    this.name = 'ApiError'
    this.status = status
    this.code = body.code
    this.details = body.details
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError
