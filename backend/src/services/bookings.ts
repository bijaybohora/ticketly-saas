import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";
import { AppError } from "../errors.js";
import { NOW } from "../sql.js";
import type { Booking, BookingLine } from "../types.js";
import {
  assertEvent,
  liveHeldSeats,
  lockUserEvent,
  releaseSeats,
  type Tx,
} from "./holds.js";
import { simulatePayment } from "./payment.js";

const include = {
  event: true,
  seats: { include: { seat: { include: { tier: true } } } },
} satisfies Prisma.BookingInclude;
type BookingRow = Prisma.BookingGetPayload<{ include: typeof include }>;

function toBooking(b: BookingRow): Booking {
  const lines = new Map<string, BookingLine & { order: number }>();
  for (const bs of b.seats) {
    const line = lines.get(bs.seat.tierId) ?? {
      tierName: bs.seat.tier.name,
      seatLabels: [],
      subtotalCents: 0,
      order: bs.seat.tier.sortOrder,
    };
    line.seatLabels.push(bs.seat.label);
    line.subtotalCents += bs.priceCents; // the price snapshot taken at purchase time
    lines.set(bs.seat.tierId, line);
  }
  return {
    id: b.id,
    eventId: b.eventId,
    eventName: b.event.name,
    venue: b.event.venue,
    startsAt: b.event.startsAt.toISOString(),
    createdAt: b.createdAt.toISOString(),
    totalCents: b.totalCents,
    lines: [...lines.values()]
      .sort((a, b) => a.order - b.order)
      .map(({ order: _order, seatLabels, ...line }) => ({
        ...line,
        seatLabels: seatLabels.sort((x, y) =>
          x.localeCompare(y, undefined, { numeric: true }),
        ),
      })),
  };
}

const findByKey = (
  db: Tx | typeof prisma,
  userId: string,
  idempotencyKey: string,
) =>
  db.booking.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey } },
    include,
  });

/**
 * POST /api/events/:eventId/hold/pay
 *
 * 1. Replay: the same (user, idempotencyKey) returns the booking it already made. Double clicks and
 *    network retries therefore never charge or book twice.
 * 2. Take the money (simulated). A failure releases the seats (402).
 * 3. In one transaction: HELD -> BOOKED only for seats the caller still holds and whose hold has not
 *    expired, then write Booking + BookingSeat with a price snapshot. If the hold ran out while the
 *    payment was in flight, nothing is booked and the caller gets 410 (a real system would void the
 *    authorisation here).
 */
export async function payHold(
  userId: string,
  eventId: string,
  idempotencyKey: string,
  opts: { simulateFailure?: boolean },
): Promise<Booking> {
  await assertEvent(eventId);

  // RACE (double click / retry): the same checkout submitted twice. The booking is keyed by
  // (userId, idempotencyKey), which is UNIQUE in the database, so a repeat gets the first result.
  // This is the fast path for the common sequential retry; the transaction below also re-checks
  // inside the lock, and a unique-violation fallback covers truly simultaneous requests.
  const replay = await findByKey(prisma, userId, idempotencyKey);
  if (replay) return toBooking(replay);

  const held = await liveHeldSeats(prisma, userId, eventId);
  if (!held.length) {
    // A concurrent request with the same key may have just booked these seats: that is a replay, not an expiry.
    const raced = await findByKey(prisma, userId, idempotencyKey);
    if (raced) return toBooking(raced);
    throw new AppError(
      410,
      "HOLD_EXPIRED",
      "Your hold expired. Please select seats again.",
    );
  }

  try {
    await simulatePayment(opts);
  } catch (err) {
    await releaseSeats(prisma, userId, eventId);
    throw err;
  }

  const ids = held.map((h) => h.id).sort();
  try {
    // The money is taken (simulated) OUTSIDE this transaction on purpose: we never keep row locks
    // open while waiting on a slow external call. The price of that choice is the window below.
    const booking = await prisma.$transaction(async (tx) => {
      await lockUserEvent(tx, userId, eventId);

      const again = await findByKey(tx, userId, idempotencyKey);
      if (again) return again;

      // RACE (pay vs expiry): the 3 minutes can run out while the payment was in flight, and another
      // user may already have taken the (then free) seat. This statement is the guard: it only books
      // seats that are STILL held by this user AND whose hold has NOT expired. If someone else took
      // the seat, heldBy no longer matches and we get fewer rows than expected, so we book nothing
      // and answer 410 instead of "stealing" the seat back. (A real payment provider would void the
      // authorisation here.) Because the seat rows are locked by this UPDATE, a second API server
      // trying to book the same seat waits and then matches 0 rows too.
      const booked = await tx.$queryRaw<{ id: string; tierId: string }[]>`
        UPDATE "Seat" SET status = 'BOOKED', "holdExpiresAt" = NULL
        WHERE id = ANY(${ids}::text[]) AND status = 'HELD' AND "heldBy" = ${userId} AND "holdExpiresAt" > ${NOW}
        RETURNING id, "tierId"`;
      // All or nothing again: a partial booking is never written.
      if (booked.length !== ids.length) {
        throw new AppError(
          410,
          "HOLD_EXPIRED",
          "Your hold expired before payment completed. Please select seats again.",
        );
      }

      // The server prices every seat from its tier. The request never carried a price.
      const tiers = await tx.tier.findMany({
        where: { id: { in: [...new Set(booked.map((s) => s.tierId))] } },
      });
      const price = new Map(tiers.map((t) => [t.id, t.priceCents]));
      const lines = booked.map((s) => ({
        seatId: s.id,
        priceCents: price.get(s.tierId)!,
      }));

      // Last line of defence: BookingSeat.seatId is UNIQUE. Even if every check above had a bug, the
      // database would refuse to put one seat into two bookings and this insert would fail.
      return tx.booking.create({
        data: {
          userId,
          eventId,
          idempotencyKey,
          totalCents: lines.reduce((sum, l) => sum + l.priceCents, 0),
          seats: { create: lines },
        },
        include,
      });
    });
    return toBooking(booking);
  } catch (err) {
    // Same key used concurrently: the unique (userId, idempotencyKey) picked one winner, return it.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const winner = await findByKey(prisma, userId, idempotencyKey);
      if (winner) return toBooking(winner);
    }
    throw err;
  }
}

/** GET /api/bookings: the caller's bookings, newest first. */
export async function listBookings(userId: string): Promise<Booking[]> {
  const rows = await prisma.booking.findMany({
    where: { userId },
    include,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toBooking);
}

/** GET /api/bookings/:bookingId */
export async function getBooking(
  userId: string,
  bookingId: string,
): Promise<Booking> {
  const row = await prisma.booking.findFirst({
    where: { id: bookingId, userId },
    include,
  });
  if (!row) throw new AppError(404, "BOOKING_NOT_FOUND", "Booking not found.");
  return toBooking(row);
}
