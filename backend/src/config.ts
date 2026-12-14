/**
 * Runtime settings. Everything has a safe default so `yarn dev` works with just DATABASE_URL.
 * Values are read when used (getters), so tests and scripts can set `process.env` at any time.
 */
const num = (name: string, fallback: number) => {
  const raw = process.env[name];
  const n = raw === undefined ? NaN : Number(raw);
  return Number.isFinite(n) ? n : fallback;
};

export const config = {
  /** How long a hold keeps seats reserved. The assignment asks for 3 minutes. */
  get holdSeconds() {
    return num("HOLD_SECONDS", 180);
  },
  /** Share of simulated payments that fail at random (the UI can also force a failure). */
  get paymentFailureRate() {
    return num("PAYMENT_FAILURE_RATE", 0.1);
  },
  /** Fake payment provider latency. Tests set this to 0. */
  get paymentDelayMs() {
    return num("PAYMENT_DELAY_MS", 500);
  },
};
