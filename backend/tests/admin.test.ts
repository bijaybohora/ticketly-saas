import type { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/db.js";
import { anglesFor, deriveCode, ringFor, slugify } from "../src/services/admin.js";

let base: string;
let close: () => void;
const created: string[] = [];

beforeAll(() => {
  const server = createApp().listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  close = () => server.close();
});
afterAll(async () => {
  close();
  await prisma.booking.deleteMany({ where: { eventId: { in: created } } }); // cascades BookingSeat
  await prisma.event.deleteMany({ where: { id: { in: created } } }); // cascades tiers, sections, seats
  await prisma.$disconnect();
});

const call = (method: string, path: string, user?: string, body?: unknown) =>
  fetch(`${base}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(user && { "x-user-id": user }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const future = () => new Date(Date.now() + 7 * 864e5).toISOString();
const testId = () => `adm-${randomUUID().slice(0, 8)}`;

const flatEvent = (id = testId()) => ({
  id,
  name: "Admin Flat Event",
  venue: "Test Hall",
  startsAt: future(),
  category: "CONCERT",
  layout: "FLAT",
  tiers: [
    { name: "VIP", priceCents: 10_000, seats: 4 },
    { name: "General Admission", priceCents: 1_000, seats: 6, code: "gen" },
  ],
});

const stadiumEvent = (id = testId()) => ({
  id,
  name: "Admin Stadium Event",
  venue: "Test Stadium",
  startsAt: future(),
  category: "SPORTS",
  layout: "STADIUM",
  tiers: [
    { name: "Lower Bowl", priceCents: 9_000, sections: [{ name: "Lower North", rows: 2, seatsPerRow: 3 }, { name: "Lower South", rows: 2, seatsPerRow: 3 }] },
    { name: "Upper Bowl", priceCents: 4_500, sections: [{ name: "Upper Ring", rows: 3, seatsPerRow: 4, code: "UR" }] },
  ],
});

async function post(body: unknown) {
  const res = await call("POST", "/admin/events", undefined, body);
  const json = await res.json();
  if (res.status === 201) created.push(json.id);
  return { status: res.status, json };
}

describe("admin create event", () => {
  it("creates a FLAT event with readable ids, derived codes and all seats available", async () => {
    const body = flatEvent();
    const { status, json } = await post(body);
    expect(status).toBe(201);
    expect(json).toMatchObject({ id: body.id, layout: "FLAT", seatsTotal: 10, seatsAvailable: 10, fromPriceCents: 1_000 });
    expect(json.tiers.map((t: { name: string; sortOrder: number }) => [t.name, t.sortOrder])).toEqual([["VIP", 0], ["General Admission", 1]]);
    expect(json.sections.map((s: { code: string; shape: unknown }) => [s.code, s.shape])).toEqual([["VIP", null], ["GEN", null]]);

    const seat = await prisma.seat.findUniqueOrThrow({ where: { id: `${body.id}-vip:1` } });
    expect(seat).toMatchObject({ label: "VIP-01", row: null, number: 1, status: "AVAILABLE", sectionId: `${body.id}-vip:ALL` });
    expect(await prisma.seat.count({ where: { eventId: body.id, label: { startsWith: "GEN-" } } })).toBe(6);
  });

  it("creates a STADIUM event with sections, generated map shapes and per-row labels", async () => {
    const body = stadiumEvent();
    const { status, json } = await post(body);
    expect(status).toBe(201);
    expect(json).toMatchObject({ layout: "STADIUM", seatsTotal: 2 * 3 * 2 + 12, seatsAvailable: 24 });
    expect(json.sections.map((s: { code: string }) => s.code)).toEqual(["LN", "LS", "UR"]);
    for (const s of json.sections) {
      expect(s.shape).toEqual(expect.objectContaining({ innerRadius: expect.any(Number), outerRadius: expect.any(Number), startAngle: expect.any(Number), endAngle: expect.any(Number) }));
      expect(s.shape.outerRadius).toBeGreaterThan(s.shape.innerRadius);
    }
    const seat = await prisma.seat.findUniqueOrThrow({ where: { id: `${body.id}-lower-bowl:LN:B2` } });
    expect(seat).toMatchObject({ label: "LN-B2", row: "B", number: 2 });
  });

  it("generates an id from the name when none is given", async () => {
    const { id: _omit, ...body } = flatEvent();
    const { status, json } = await post(body);
    expect(status).toBe(201);
    expect(json.id).toMatch(/^admin-flat-event-[0-9a-f]{6}$/);
  });

  it("creates events that can be held and paid like seeded ones", async () => {
    const { json } = await post(flatEvent());
    const seatsRes = await call("GET", `/events/${json.id}/sections/${json.sections[0].id}/seats`, "admin-tester");
    const seats = (await seatsRes.json()).seats as { id: string }[];
    expect(seats).toHaveLength(4);

    const hold = await call("POST", `/events/${json.id}/hold`, "admin-tester", { seatIds: [seats[0].id] });
    expect(hold.status).toBe(201);
    expect((await hold.json()).totalCents).toBe(10_000);
    const pay = await call("POST", `/events/${json.id}/hold/pay`, "admin-tester", { idempotencyKey: `admin-key-${randomUUID()}` });
    expect(pay.status).toBe(201);
  });

  it("returns 409 for a duplicate event id", async () => {
    const body = flatEvent();
    expect((await post(body)).status).toBe(201);
    const again = await post(body);
    expect(again.status).toBe(409);
    expect(again.json.error.code).toBe("EVENT_EXISTS");
  });

  it("rejects invalid input with 400 and a readable message", async () => {
    const cases: [string, unknown, RegExp][] = [
      ["past date", { ...flatEvent(), startsAt: new Date(Date.now() - 1000).toISOString() }, /future/],
      ["missing name", { ...flatEvent(), name: "  " }, /Name is required/],
      ["no tiers", { ...flatEvent(), tiers: [] }, /at least one tier/i],
      ["duplicate tier name", { ...flatEvent(), tiers: [{ name: "VIP", priceCents: 100, seats: 1 }, { name: "vip", priceCents: 200, seats: 1 }] }, /used twice/],
      ["zero seats", { ...flatEvent(), tiers: [{ name: "VIP", priceCents: 100, seats: 0 }] }, /at least 1/],
      ["zero price", { ...flatEvent(), tiers: [{ name: "VIP", priceCents: 0, seats: 1 }] }, /at least 1/],
      ["fractional price", { ...flatEvent(), tiers: [{ name: "VIP", priceCents: 10.5, seats: 1 }] }, /whole number/],
      ["flat tier without seats", { ...flatEvent(), tiers: [{ name: "VIP", priceCents: 100 }] }, /needs a seat count/],
      ["stadium tier without sections", { ...stadiumEvent(), tiers: [{ name: "Lower", priceCents: 100 }] }, /at least one section/],
      ["stadium tier with plain seats", { ...stadiumEvent(), tiers: [{ name: "Lower", priceCents: 100, seats: 5, sections: [{ name: "A", rows: 1, seatsPerRow: 1 }] }] }, /only for flat/],
      ["too many seats", { ...flatEvent(), tiers: [1, 2, 3].map((n) => ({ name: `T${n}`, priceCents: 100, seats: 2000 })) }, /at most 5000/],
      ["bad layout", { ...flatEvent(), layout: "ARENA" }, /Choose a layout/],
      ["bad id", { ...flatEvent(), id: "Bad Id!" }, /Event id/],
      ["duplicate explicit codes", { ...stadiumEvent(), tiers: [{ name: "Lower", priceCents: 100, sections: [{ name: "A", rows: 1, seatsPerRow: 1, code: "X" }, { name: "B", rows: 1, seatsPerRow: 1, code: "x" }] }] }, /used twice/],
    ];
    for (const [label, body, message] of cases) {
      const { status, json } = await post(body);
      expect(status, label).toBe(400);
      expect(json.error.code, label).toBe("VALIDATION_ERROR");
      expect(json.error.message, label).toMatch(message);
    }
  });
});

describe("admin helpers", () => {
  it("slugifies and derives codes", () => {
    expect(slugify("Himalayan Rock Festival!")).toBe("himalayan-rock-festival");
    expect(slugify("Café  Nuit")).toBe("cafe-nuit");
    expect(deriveCode("Front Row")).toBe("FR");
    expect(deriveCode("Orchestra")).toBe("ORC");
    expect(deriveCode("Lower Bowl North")).toBe("LBN");
  });

  it("stacks tier rings without overlap and inside the map", () => {
    for (const layout of ["STADIUM", "AUDITORIUM"] as const) {
      const max = layout === "STADIUM" ? 388 : 470;
      for (let count = 1; count <= 8; count++) {
        const rings = Array.from({ length: count }, (_, i) => ringFor(layout, i, count));
        rings.forEach((r, i) => {
          expect(r.outerRadius).toBeGreaterThan(r.innerRadius);
          expect(r.outerRadius).toBeLessThanOrEqual(max);
          if (i > 0) expect(r.innerRadius).toBeGreaterThan(rings[i - 1].outerRadius);
        });
      }
    }
  });

  it("splits angles evenly and keeps every arc at most 180 degrees (the map adds a gap, so it draws less)", () => {
    for (const layout of ["STADIUM", "AUDITORIUM"] as const) {
      for (let count = 1; count <= 12; count++) {
        for (let i = 0; i < count; i++) {
          const { startAngle, endAngle } = anglesFor(layout, i, count);
          expect(endAngle - startAngle).toBeGreaterThan(0);
          expect(endAngle - startAngle).toBeLessThanOrEqual(180);
        }
      }
    }
    expect(anglesFor("AUDITORIUM", 0, 2)).toEqual({ startAngle: 90, endAngle: 145 });
  });
});
