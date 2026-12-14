import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/db.js";
import { getSeats } from "../src/services/catalog.js";
import { createHold, getHold, releaseHold } from "../src/services/holds.js";
import { getBooking, listBookings, payHold } from "../src/services/bookings.js";
import { createTestEvent, seatRow, type TestEvent } from "./helpers.js";

let ev: TestEvent;
beforeAll(async () => void (ev = await createTestEvent(10, 10)));
afterAll(async () => {
  await ev.cleanup();
  await prisma.$disconnect();
});

const expire = (seatIds: string[]) =>
  prisma.seat.updateMany({ where: { id: { in: seatIds } }, data: { holdExpiresAt: new Date(Date.now() - 1000) } });

describe("hold lifecycle", () => {
  it("prices the hold on the server from tier prices", async () => {
    const hold = await createHold("alice", ev.eventId, [ev.vip[0], ev.vip[1], ev.fr[0]]);
    expect(hold.totalCents).toBe(2 * ev.vipPrice + ev.frPrice);
    expect(hold.items.map((i) => i.priceCents)).toEqual([ev.vipPrice, ev.vipPrice, ev.frPrice]);
    expect(Date.parse(hold.expiresAt) - Date.now()).toBeGreaterThan(170_000);
    expect(Date.parse(hold.expiresAt) - Date.now()).toBeLessThanOrEqual(180_000);
    expect(await getHold("alice", ev.eventId)).toMatchObject({ totalCents: hold.totalCents });
    await releaseHold("alice", ev.eventId);
  });

  it("shows seat status relative to the caller", async () => {
    await createHold("alice", ev.eventId, [ev.vip[2]]);
    const status = async (user: string) => (await getSeats(user, ev.eventId, `${ev.eventId}-vip:ALL`)).seats.find((s) => s.id === ev.vip[2])!.status;
    expect(await status("alice")).toBe("HELD_BY_ME");
    expect(await status("bob")).toBe("HELD_BY_OTHER");
    await releaseHold("alice", ev.eventId);
    expect(await status("bob")).toBe("AVAILABLE");
  });

  it("an expired hold counts as available and can be taken by someone else (lazy expiry)", async () => {
    await createHold("alice", ev.eventId, [ev.vip[3]]);
    await expire([ev.vip[3]]);
    await expect(getHold("alice", ev.eventId)).rejects.toMatchObject({ code: "HOLD_NOT_FOUND" });
    const bobs = await createHold("bob", ev.eventId, [ev.vip[3]]);
    expect(bobs.items[0].seatId).toBe(ev.vip[3]);
    expect((await seatRow(ev.vip[3])).heldBy).toBe("bob");
    await releaseHold("bob", ev.eventId);
  });

  it("releasing is idempotent", async () => {
    await releaseHold("nobody", ev.eventId);
    await releaseHold("nobody", ev.eventId);
  });
});

describe("paying", () => {
  it("books the seats, snapshots prices and appears in the user's bookings", async () => {
    await createHold("carol", ev.eventId, [ev.vip[4], ev.fr[1], ev.fr[2]]);
    const booking = await payHold("carol", ev.eventId, "key-carol-1", {});

    expect(booking.totalCents).toBe(ev.vipPrice + 2 * ev.frPrice);
    expect(booking.lines).toEqual([
      { tierName: "VIP", seatLabels: ["VIP-05"], subtotalCents: ev.vipPrice },
      { tierName: "Front Row", seatLabels: ["FR-02", "FR-03"], subtotalCents: 2 * ev.frPrice },
    ]);
    for (const id of [ev.vip[4], ev.fr[1], ev.fr[2]]) {
      const seat = await seatRow(id);
      expect(seat).toMatchObject({ status: "BOOKED", heldBy: "carol", holdExpiresAt: null });
    }
    expect((await listBookings("carol")).map((b) => b.id)).toContain(booking.id);
    expect(await listBookings("bob")).toEqual([]);
    expect(await getBooking("carol", booking.id)).toMatchObject({ id: booking.id });
    await expect(getBooking("bob", booking.id)).rejects.toMatchObject({ code: "BOOKING_NOT_FOUND" });
  });

  it("is idempotent: the same key twice, even concurrently, makes one booking", async () => {
    await createHold("dave", ev.eventId, [ev.vip[5]]);
    const [a, b, c] = await Promise.all([1, 2, 3].map(() => payHold("dave", ev.eventId, "key-dave-1", {})));
    expect(new Set([a.id, b.id, c.id]).size).toBe(1);
    expect(await prisma.booking.count({ where: { userId: "dave" } })).toBe(1);
    expect(await prisma.bookingSeat.count({ where: { seatId: ev.vip[5] } })).toBe(1);
    // A later retry (e.g. the response was lost) still returns the same booking.
    expect((await payHold("dave", ev.eventId, "key-dave-1", {})).id).toBe(a.id);
  });

  it("a failed payment releases the seats and books nothing", async () => {
    await createHold("erin", ev.eventId, [ev.vip[6]]);
    await expect(payHold("erin", ev.eventId, "key-erin-1", { simulateFailure: true })).rejects.toMatchObject({ code: "PAYMENT_FAILED", status: 402 });
    expect((await seatRow(ev.vip[6])).status).toBe("AVAILABLE");
    expect(await prisma.booking.count({ where: { userId: "erin" } })).toBe(0);
    // ... and the seat can be held again right away.
    await expect(createHold("frank", ev.eventId, [ev.vip[6]])).resolves.toBeTruthy();
    await releaseHold("frank", ev.eventId);
  });

  it("paying after the hold expired answers 410 and books nothing", async () => {
    await createHold("gina", ev.eventId, [ev.vip[7]]);
    await expire([ev.vip[7]]);
    await expect(payHold("gina", ev.eventId, "key-gina-1", {})).rejects.toMatchObject({ code: "HOLD_EXPIRED", status: 410 });
    expect(await prisma.booking.count({ where: { userId: "gina" } })).toBe(0);
  });

  it("a booked seat can never be held again, and expiry cannot free it", async () => {
    const seat = ev.vip[4]; // booked by carol above
    await expect(createHold("mallory", ev.eventId, [seat])).rejects.toMatchObject({ code: "SEATS_UNAVAILABLE" });
    await prisma.$executeRaw`UPDATE "Seat" SET "holdExpiresAt" = NULL WHERE id = ${seat}`; // booked rows have no expiry
    await expect(createHold("mallory", ev.eventId, [seat])).rejects.toMatchObject({ code: "SEATS_UNAVAILABLE" });
  });

  it("the database refuses impossible seat states and double bookings", async () => {
    // HELD without a holder / expiry violates the CHECK constraint.
    await expect(prisma.$executeRaw`UPDATE "Seat" SET status = 'HELD' WHERE id = ${ev.fr[5]}`).rejects.toThrow(/Seat_status_fields_check/);
    // A seat in two bookings violates BookingSeat.seatId UNIQUE.
    const booked = await prisma.bookingSeat.findFirstOrThrow({ where: { seat: { eventId: ev.eventId } } });
    const other = await prisma.booking.findFirstOrThrow({ where: { eventId: ev.eventId, NOT: { id: booked.bookingId } } });
    await expect(prisma.bookingSeat.create({ data: { bookingId: other.id, seatId: booked.seatId, priceCents: 1 } })).rejects.toThrow(/Unique constraint/);
  });
});
