/**
 * Race-condition demo: `yarn demo:race`
 *
 * Shows, with real concurrent requests against real Postgres, why the booking code is built the way
 * it is. It creates a throwaway event (your demo data is untouched), runs four scenarios and
 * deletes the event again.
 *
 *   0. The NAIVE way ("read the seat, check it is free, then write")      -> double booking
 *   1. 50 users hit the same seat through the real API at the same time    -> exactly one winner
 *   2. 20 users want the same 4 seats, asking in opposite orders           -> one winner, no partial holds, no deadlock
 *   3. One user pays 5 times at once with the same idempotency key         -> one booking, one charge
 *
 * Nothing is mocked: scenarios 1-3 go over HTTP through Express, the services and the SQL in
 * `src/services/holds.ts` / `bookings.ts`.
 */
import type { AddressInfo } from "node:net";
import { createApp } from "../src/app.js";
import { prisma } from "../src/db.js";
import { createTestEvent } from "../tests/helpers.js";

process.env.PAYMENT_DELAY_MS ??= "0";
process.env.PAYMENT_FAILURE_RATE ??= "0";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const users = (n: number, prefix: string) => Array.from({ length: n }, (_, i) => `${prefix}-${i + 1}`);
const line = (s = "") => console.log(s);
const title = (s: string) => console.log(`\n\x1b[1m${s}\x1b[0m`);
const ok = (s: string) => console.log(`  \x1b[32m✔\x1b[0m ${s}`);
const bad = (s: string) => console.log(`  \x1b[31m✘\x1b[0m ${s}`);

/** The tempting-but-wrong implementation: check in application code, then write. */
async function naiveHold(user: string, seatId: string): Promise<boolean> {
  const seat = await prisma.seat.findUniqueOrThrow({ where: { id: seatId } });
  if (seat.status !== "AVAILABLE") return false; // 1. READ  "is it free?"
  await sleep(5); //                                  ...any real work happens here (validation, pricing, logging)
  await prisma.seat.update({
    //                                               2. WRITE "take it"  (nothing stops two requests from both getting here)
    where: { id: seatId },
    data: { status: "HELD", heldBy: user, holdExpiresAt: new Date(Date.now() + 180_000) },
  });
  return true;
}

async function main() {
  const ev = await createTestEvent(10, 10);
  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  const call = (method: string, path: string, user: string, body?: unknown) =>
    fetch(`${base}${path}`, {
      method,
      headers: { "content-type": "application/json", "x-user-id": user },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  try {
    /* ---------------------------------------------------------------- 0 */
    title("Scenario 0: the NAIVE approach (read, check, then write). This is what we avoid.");
    const naiveSeat = ev.vip[0];
    const naive = await Promise.all(users(50, "naive").map((u) => naiveHold(u, naiveSeat)));
    const naiveWinners = naive.filter(Boolean).length;
    line(`  50 users clicked the same seat at the same moment.`);
    (naiveWinners === 1 ? ok : bad)(`${naiveWinners} users were told "the seat is yours"  (should be exactly 1)`);
    const naiveRow = await prisma.seat.findUniqueOrThrow({ where: { id: naiveSeat } });
    line(`  The database remembers only the last writer (${naiveRow.heldBy}); the other ${naiveWinners - 1} people were promised a seat they do not have.`);
    await prisma.seat.update({ where: { id: naiveSeat }, data: { status: "AVAILABLE", heldBy: null, holdExpiresAt: null } });

    /* ---------------------------------------------------------------- 1 */
    title("Scenario 1: 50 users hit the same seat through the real API");
    const seat = ev.vip[1];
    const t1 = Date.now();
    const res1 = await Promise.all(users(50, "race").map((u) => call("POST", `/events/${ev.eventId}/hold`, u, { seatIds: [seat] })));
    const wins = res1.filter((r) => r.status === 201).length;
    const conflicts = res1.filter((r) => r.status === 409).length;
    line(`  ${res1.length} simultaneous requests finished in ${Date.now() - t1} ms`);
    (wins === 1 ? ok : bad)(`${wins} got 201 (hold created)         expected 1`);
    (conflicts === 49 ? ok : bad)(`${conflicts} got 409 SEATS_UNAVAILABLE      expected 49`);
    const heldBy = await prisma.seat.findMany({ where: { id: seat, status: "HELD" }, select: { heldBy: true } });
    (heldBy.length === 1 ? ok : bad)(`database: the seat is held by exactly one user (${heldBy[0]?.heldBy})`);

    /* ---------------------------------------------------------------- 2 */
    title("Scenario 2: 20 users want the same 4 seats, asking in opposite orders");
    const group = ev.vip.slice(2, 6);
    const res2 = await Promise.all(
      users(20, "group").map((u, i) => call("POST", `/events/${ev.eventId}/hold`, u, { seatIds: i % 2 ? [...group].reverse() : group })),
    );
    const w2 = res2.filter((r) => r.status === 201).length;
    const c2 = res2.filter((r) => r.status === 409).length;
    (w2 === 1 && c2 === 19 ? ok : bad)(`${w2} winner, ${c2} conflicts, ${res2.length - w2 - c2} other errors (a deadlock would show up here as a 500)`);
    const rows = await prisma.seat.findMany({ where: { id: { in: group } }, select: { heldBy: true, status: true } });
    (new Set(rows.map((r) => r.heldBy)).size === 1 && rows.every((r) => r.status === "HELD") ? ok : bad)(
      `database: all 4 seats belong to the same single user (${rows[0]?.heldBy}); nobody holds a partial group`,
    );

    /* ---------------------------------------------------------------- 3 */
    title("Scenario 3: one user pays 5 times at once (double click / retry) with the same idempotency key");
    await call("POST", `/events/${ev.eventId}/hold`, "payer", { seatIds: [ev.fr[0], ev.fr[1]] });
    const res3 = await Promise.all(
      Array.from({ length: 5 }, () => call("POST", `/events/${ev.eventId}/hold/pay`, "payer", { idempotencyKey: "demo-key-0001" })),
    );
    const bookings = await Promise.all(res3.map((r) => r.json()));
    const ids = new Set(bookings.map((b) => b.id));
    (res3.every((r) => r.status === 201) && ids.size === 1 ? ok : bad)(`5 requests -> ${ids.size} distinct booking id (${[...ids][0]?.slice(0, 8)}...)`);
    const count = await prisma.booking.count({ where: { userId: "payer" } });
    const seatLinks = await prisma.bookingSeat.count({ where: { booking: { userId: "payer" } } });
    (count === 1 && seatLinks === 2 ? ok : bad)(`database: ${count} booking row, ${seatLinks} booked seats (each seat appears in at most one booking)`);

    title("Result");
    line("  The naive code double-books under load; the real code does not, because the check and the");
    line("  write are ONE atomic statement and Postgres makes concurrent writers queue on the seat row.");
    line("  See backend/src/services/holds.ts and README section 9.\n");
  } finally {
    server.close();
    await ev.cleanup();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
