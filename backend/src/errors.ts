import type { ApiErrorBody, ApiErrorCode } from "./types.js";

/** An error the client should see, serialised as `{ "error": { code, message, details? } }`. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: ApiErrorBody["details"],
  ) {
    super(message);
    this.name = "AppError";
  }

  toBody(): { error: ApiErrorBody } {
    return { error: { code: this.code, message: this.message, ...(this.details && { details: this.details }) } };
  }
}
