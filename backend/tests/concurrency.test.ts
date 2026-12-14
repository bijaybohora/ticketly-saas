import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/db.js";
import { AppError } from "../src/errors.js";
import { createHold } from "../src/services/holds.js";
import { createTestEvent, seatRow, users, type TestEvent } from "./helpers.js";

let ev: TestEvent;
beforeAll(async () => void (ev = await createTestEvent(10, 10)));
afterAll(async () => {
  await ev.cleanup();
  await prisma.$disconnect();
});

const settle = <T>(promises: Promise<T>[]) => Promise.allSettled(promises);
const failures = (rs: PromiseSettledResult<unknown>[]) => rs.filter((r): r is PromiseRejectedResult => r.status === "rejected").map((r) => r.reason);

describe("holding seats under contention", () => {
  it("lets exactly one of 25 simultaneous users hold the same seat", async () => {
    const seat = ev.vip[0];
    const results = await settle(users(25, "race").map((u) => createHold(u, ev.eventId, [seat])));

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const errs = failures(results);
    expect(errs).toHaveLength(24);
    for (const e of errs) {
      expect(e).toBeInstanceOf(AppError);
      expect(e.code).toBe("SEATS_UNAVAILABLE");
      expect(e.status).toBe(409);
      expect(e.details.unavailableSeatIds).toEqual([seat]);
    }
    const winner = results.find((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof createHold>>> => r.status === "fulfilled")!;
    expect((await seatRow(seat)).status).toBe("HELD");
    expect(winner.value.items.map((i) => i.seatId)).toEqual([seat]);
  });

  it("is all or nothing: overlapping multi-seat requests never leave a partial hold", async () => {
    // Everyone asks for the same 4 seats, in different orders (the deadlock-prone case).
    const seats = ev.vip.slice(1, 5);
    const orders = users(12, "multi").map((u, i) => [u, i % 2 ? [...seats].reverse() : seats] as const);
    const results = await settle(orders.map(([u, ids]) => createHold(u, ev.eventId, [...ids])));

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(failures(results).every((e) => e.code === "SEATS_UNAVAILABLE")).toBe(true);

    const rows = await prisma.seat.findMany({ where: { id: { in: seats } } });
    expect(new Set(rows.map((r) => r.heldBy)).size).toBe(1); // all four belong to the same user
    expect(rows.every((r) => r.status === "HELD")).toBe(true);
  });

  it("a losing request holds nothing, even for the seats it could have had", async () => {
    const free = ev.fr[0];
    const contested = ev.vip[0]; // already held by someone in the first test
    await expect(createHold("loser", ev.eventId, [free, contested])).rejects.toMatchObject({ code: "SEATS_UNAVAILABLE" });
    expect((await seatRow(free)).status).toBe("AVAILABLE"); // rolled back
  });

  it("many users on many seats: no seat is ever held by two users", async () => {
    const targets = ev.fr.slice(0, 8);
    const results = await settle(users(40, "many").map((u, i) => createHold(u, ev.eventId, [targets[i % targets.length]])));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(targets.length);
    const rows = await prisma.seat.findMany({ where: { id: { in: targets } } });
    expect(new Set(rows.map((r) => r.heldBy)).size).toBe(targets.length);
  });

  it("rejects a second hold by the same user, even when requested twice at once", async () => {
    const [a, b] = ev.fr.slice(8, 10);
    const results = await settle([createHold("greedy", ev.eventId, [a]), createHold("greedy", ev.eventId, [b])]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(failures(results)[0]).toMatchObject({ code: "HOLD_EXISTS" });
  });

  it("validates input: unknown seats and seats of another event are rejected", async () => {
    await expect(createHold("v", ev.eventId, ["does-not-exist"])).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(createHold("v", "no-such-event", [ev.vip[9]])).rejects.toMatchObject({ code: "EVENT_NOT_FOUND" });
  });
});
