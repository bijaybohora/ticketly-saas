import { config } from "../config.js";
import { AppError } from "../errors.js";

/**
 * Simulated payment provider. Resolves on success and throws 402 PAYMENT_FAILED on failure.
 * Fails when the caller asks for it (demo checkbox) or at random (PAYMENT_FAILURE_RATE, 10%).
 */
export async function simulatePayment(opts: { simulateFailure?: boolean }): Promise<void> {
  if (config.paymentDelayMs > 0) await new Promise((r) => setTimeout(r, config.paymentDelayMs));
  if (opts.simulateFailure || Math.random() < config.paymentFailureRate) {
    throw new AppError(402, "PAYMENT_FAILED", "Payment failed. Your seats were released.");
  }
}
