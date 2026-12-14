/**
 * Seat holds: the heart of the "no double booking" guarantee.
 *
 * CONCURRENCY MODEL (Postgres only, no Redis)
 * -------------------------------------------
 * The Seat row is the lock. A seat is free when status = AVAILABLE, or HELD with an expired
 * holdExpiresAt (lazy expiry: nothing needs to run for a seat to become free again).
 *
 * To hold seats we run, inside one transaction:
 *   1. SELECT ... ORDER BY id FOR UPDATE   lock the requested rows, always in the same order, so two
 *                                          requests with overlapping seats queue up instead of
 *                                          deadlocking
 *   2. UPDATE ... WHERE <seat is free>     conditional update, evaluated on the freshest committed row
 *      RETURNING id                        after the lock is granted
 *   3. fewer rows returned than requested  -> throw, the transaction rolls back, nothing is held
 *      (all or nothing; the caller gets 409 with the seats that were lost)
 *
 * With 1000 users clicking the same seat, Postgres serialises them on that one row: exactly one
 * UPDATE sees the seat free and wins; everyone else waits microseconds, then sees it held and loses.
 * The check and the write are the same statement, so there is no read-then-write race.
 *
 * Belt and braces: BookingSeat.seatId is UNIQUE and the Seat CHECK constraint forbids impossible
 * states, so even a bug here cannot create two bookings for one seat.
 *
 * AT SCALE (not built here, see README): put Redis in front (`SET seat:{id} user NX EX 180`) to
 * absorb the thundering herd and reject losers without touching Postgres; Postgres stays the source
 * of truth. A virtual waiting room throttles entry for very hot events.
 */
import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";
import { config } from "../config.js";
import { AppError } from "../errors.js";
import { NOW } from "../sql.js";
import type { Hold, HoldItem } from "../types.js";

export type Tx = Prisma.TransactionClient;
type Db = Tx | typeof prisma;

interface HeldRow {
  id: string;
  label: string;
  tierId: string;
  tierName: string;
  priceCents: number;
  sortOrder: number;
  sectionName: string;
  holdExpiresAt: Date;
}

export async function assertEvent(eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true },
  });
  if (!event) throw new AppError(404, "EVENT_NOT_FOUND", "Event not found.");
}

/**
 * Serialise requests of the same user for the same event (hold / pay / release). Seat locking
 * already protects against other users; this makes "one active hold per user per event" and
 * "pay twice with the same key" race free too. Released automatically at commit.
 */
export async function lockUserEvent(tx: Tx, userId: string, eventId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${userId}:${eventId}`}, 0))`;
}

/** The caller's live (not expired) held seats for an event, with tier prices (server side pricing). */
export function liveHeldSeats(db: Db, userId: string, eventId: string) {
  return db.$queryRaw<HeldRow[]>`
    SELECT s.id, s.label, s."tierId", t.name AS "tierName", t."priceCents", t."sortOrder",
           sec.name AS "sectionName", s."holdExpiresAt"
    FROM "Seat" s
    JOIN "Tier" t ON t.id = s."tierId"
    JOIN "Section" sec ON sec.id = s."sectionId"
    WHERE s."eventId" = ${eventId} AND s."heldBy" = ${userId}
      AND s.status = 'HELD' AND s."holdExpiresAt" > ${NOW}`;
}

const byLabel = (a: { label: string }, b: { label: string }) =>
  a.label.localeCompare(b.label, undefined, { numeric: true });

export function toHold(eventId: string, rows: HeldRow[]): Hold {
  const items: HoldItem[] = [...rows]
    .sort((a, b) => a.sortOrder - b.sortOrder || byLabel(a, b))
    .map((r) => ({
      seatId: r.id,
      label: r.label,
      sectionName: r.sectionName,
      tierId: r.tierId,
      tierName: r.tierName,
      priceCents: r.priceCents,
    }));
  return {
    eventId,
    // The hold as a whole ends when its earliest seat does (all seats of one hold share one expiry).
    expiresAt: new Date(
      Math.min(...rows.map((r) => r.holdExpiresAt.getTime())),
    ).toISOString(),
    items,
    totalCents: items.reduce((sum, i) => sum + i.priceCents, 0),
  };
}

/** GET /api/events/:eventId/hold */
export async function getHold(userId: string, eventId: string): Promise<Hold> {
  await assertEvent(eventId);
  const rows = await liveHeldSeats(prisma, userId, eventId);
  if (!rows.length)
    throw new AppError(
      404,
      "HOLD_NOT_FOUND",
      "You have no seats on hold for this event.",
    );
  return toHold(eventId, rows);
}

/** POST /api/events/:eventId/hold. All or nothing. */
export async function createHold(
  userId: string,
  eventId: string,
  seatIds: string[],
): Promise<Hold> {
  await assertEvent(eventId);
  const ids = [...new Set(seatIds)].sort();

  // Everything below is ONE transaction (default isolation: READ COMMITTED). Either every seat is
  // claimed or the transaction is rolled back and none is. See the header comment for the why.
  return prisma.$transaction(async (tx) => {
    // RACE: the same user firing two hold requests at once (double click, two tabs). Seat locks
    // protect against OTHER users; this advisory lock serialises the user against themselves, so
    // the "already holding?" check below cannot be fooled by a request that has not committed yet.
    await lockUserEvent(tx, userId, eventId);

    if ((await liveHeldSeats(tx, userId, eventId)).length) {
      throw new AppError(
        409,
        "HOLD_EXISTS",
        "You already have seats on hold for this event.",
      );
    }

    // 1. LOCK. Take row locks on every requested seat, always in ascending id order.
    //    RACE (deadlock): Alice asks for [A, B] and Bob asks for [B, A]. If each locked in the order
    //    given, Alice would hold A and wait for B while Bob holds B and waits for A: a deadlock.
    //    Sorting the ids gives every request the same lock order, so one simply waits for the other.
    //    This also validates that every id exists and belongs to this event (unknown ids are not returned).
    //    A concurrent request for any of these seats now BLOCKS here until we commit or roll back.
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "Seat" WHERE id = ANY(${ids}::text[]) AND "eventId" = ${eventId} ORDER BY id FOR UPDATE`;
    if (locked.length !== ids.length) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "One or more seats do not belong to this event.",
      );
    }

    // 2. CLAIM. The check ("is the seat free?") and the write ("take it") are the SAME statement, and
    //    we hold the row locks, so nobody can change the seats between the two. A seat whose hold
    //    expired counts as free (lazy expiry), so no cleanup job is needed.
    //    RACE (the classic double booking): 1000 users click one seat. They all reach step 1, but
    //    Postgres lets one through at a time. The first one's UPDATE matches the row and commits;
    //    every later one re-reads the committed row, sees status = 'HELD' with a live expiry, matches
    //    0 rows, and loses. Compare with "SELECT, check in JS, then UPDATE" which lets many through.
    //    The time is the database's own clock (NOW), never the Node server's.
    const won = await tx.$queryRaw<{ id: string }[]>`
      UPDATE "Seat"
      SET status = 'HELD', "heldBy" = ${userId},
          "holdExpiresAt" = ${NOW} + make_interval(secs => ${config.holdSeconds}::double precision)
      WHERE id = ANY(${ids}::text[])
        AND (status = 'AVAILABLE' OR (status = 'HELD' AND "holdExpiresAt" < ${NOW}))
      RETURNING id`;

    // 3. ALL OR NOTHING. RETURNING gives back only the seats we actually won. If that is fewer than
    //    requested, someone beat us to at least one. Throwing here ROLLS BACK the UPDATE above, so
    //    the seats we did win are released again and the user never ends up with half a group.
    //    The error lists exactly which seats were lost so the UI can drop them from the selection.
    if (won.length !== ids.length) {
      const wonIds = new Set(won.map((r) => r.id));
      const unavailableSeatIds = ids.filter((id) => !wonIds.has(id));
      throw new AppError(
        409,
        "SEATS_UNAVAILABLE",
        `${unavailableSeatIds.length === 1 ? "A seat was" : `${unavailableSeatIds.length} seats were`} just taken. Your hold was not created.`,
        { unavailableSeatIds },
      );
    }

    return toHold(eventId, await liveHeldSeats(tx, userId, eventId));
  });
}

/** Free every seat the user holds for an event (live or expired). Idempotent. */
export async function releaseSeats(db: Db, userId: string, eventId: string) {
  await db.$executeRaw`
    UPDATE "Seat" SET status = 'AVAILABLE', "heldBy" = NULL, "holdExpiresAt" = NULL
    WHERE "eventId" = ${eventId} AND "heldBy" = ${userId} AND status = 'HELD'`;
}

/** DELETE /api/events/:eventId/hold */
export async function releaseHold(
  userId: string,
  eventId: string,
): Promise<void> {
  await assertEvent(eventId);
  await releaseSeats(prisma, userId, eventId);
}
