import { Prisma } from "@prisma/client";

/**
 * "Now" for every seat-lock decision, taken from the database clock, not from Node.
 *
 * - One clock for all API instances, so servers with skewed clocks cannot disagree about whether a
 *   hold has expired.
 * - Prisma stores DateTime as `timestamp` without time zone, in UTC. `AT TIME ZONE 'UTC'` makes the
 *   comparison correct whatever time zone the Postgres session uses.
 * - `clock_timestamp()` (not `now()`) is the real current time. `now()` is frozen at the start of the
 *   transaction, which would be stale after waiting for a row lock.
 */
export const NOW = Prisma.sql`(clock_timestamp() AT TIME ZONE 'UTC')`;

/** An expired hold counts as available (lazy expiry: nothing has to run to free the seat). */
export const SEAT_IS_AVAILABLE = Prisma.sql`(s.status = 'AVAILABLE' OR (s.status = 'HELD' AND s."holdExpiresAt" < ${NOW}))`;
