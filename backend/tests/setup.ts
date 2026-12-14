// Tests talk to the real Postgres from backend/.env (they create their own events and delete them).
try {
  process.loadEnvFile(".env");
} catch {
  /* DATABASE_URL may already be set in the environment (CI) */
}
process.env.PAYMENT_DELAY_MS = "0"; // no fake provider latency
process.env.PAYMENT_FAILURE_RATE = "0"; // deterministic; failures are forced per test
