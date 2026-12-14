import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/db.js";
import { createTestEvent, type TestEvent } from "./helpers.js";

let ev: TestEvent;
let base: string;
let close: () => void;

beforeAll(async () => {
  ev = await createTestEvent(5, 5);
  const server = createApp().listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  close = () => server.close();
});
afterAll(async () => {
  close();
  await ev.cleanup();
  await prisma.$disconnect();
});

const call = (method: string, path: string, user?: string, body?: unknown) =>
  fetch(`${base}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(user && { "x-user-id": user }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

describe("HTTP contract", () => {
  it("lists events and the venue map with counts", async () => {
    const list = await (await call("GET", "/events")).json();
    expect(list.find((e: { id: string }) => e.id === ev.eventId)).toMatchObject({ seatsTotal: 10, seatsAvailable: 10, fromPriceCents: ev.frPrice });
    const detail = await (await call("GET", `/events/${ev.eventId}`)).json();
    expect(detail.sections).toHaveLength(2);
    expect(detail.sections[0]).toMatchObject({ shape: null, seatsTotal: 5 });
  });

  it("uses the error envelope", async () => {
    const missing = await call("GET", "/events/nope");
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: { code: "EVENT_NOT_FOUND", message: "Event not found." } });

    const noUser = await call("GET", `/events/${ev.eventId}/hold`);
    expect(noUser.status).toBe(400);
    expect((await noUser.json()).error.code).toBe("VALIDATION_ERROR");

    const bad = await call("POST", `/events/${ev.eventId}/hold`, "alice", { seatIds: [] });
    expect(bad.status).toBe(400);
    expect((await bad.json()).error.message).toBe("Select at least one seat.");
  });

  it("hold -> conflict -> release -> pay, as the frontend drives it", async () => {
    const hold = await call("POST", `/events/${ev.eventId}/hold`, "alice", { seatIds: [ev.vip[0]] });
    expect(hold.status).toBe(201);

    const clash = await call("POST", `/events/${ev.eventId}/hold`, "bob", { seatIds: [ev.vip[0], ev.vip[1]] });
    expect(clash.status).toBe(409);
    expect((await clash.json()).error).toMatchObject({ code: "SEATS_UNAVAILABLE", details: { unavailableSeatIds: [ev.vip[0]] } });

    expect((await call("GET", `/events/${ev.eventId}/hold`, "bob")).status).toBe(404);
    expect((await call("GET", `/events/${ev.eventId}/hold`, "alice")).status).toBe(200);

    const pay = await call("POST", `/events/${ev.eventId}/hold/pay`, "alice", { idempotencyKey: "http-key-0001" });
    expect(pay.status).toBe(201);
    const booking = await pay.json();
    expect(booking.totalCents).toBe(ev.vipPrice);
    expect((await call("GET", `/bookings/${booking.id}`, "alice")).status).toBe(200);
    expect((await call("GET", `/bookings/${booking.id}`, "bob")).status).toBe(404);

    expect((await call("DELETE", `/events/${ev.eventId}/hold`, "bob")).status).toBe(204);
  });
});
