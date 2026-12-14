import { randomUUID } from "node:crypto";
import { prisma } from "../src/db.js";

export interface TestEvent {
  eventId: string;
  vipPrice: number;
  frPrice: number;
  vip: string[]; // seat ids
  fr: string[];
  cleanup: () => Promise<void>;
}

/** An isolated FLAT event (VIP $100, Front Row $50) so tests never touch the demo seed data. */
export async function createTestEvent(vipSeats = 5, frSeats = 5): Promise<TestEvent> {
  const eventId = `test-${randomUUID().slice(0, 8)}`;
  const vipPrice = 10_000;
  const frPrice = 5_000;
  await prisma.event.create({
    data: { id: eventId, name: "Test Event", venue: "Test Hall", startsAt: new Date(Date.now() + 864e5), category: "CONCERT", layout: "FLAT" },
  });
  await prisma.tier.createMany({
    data: [
      { id: `${eventId}-vip`, eventId, name: "VIP", priceCents: vipPrice, sortOrder: 0 },
      { id: `${eventId}-fr`, eventId, name: "Front Row", priceCents: frPrice, sortOrder: 1 },
    ],
  });
  await prisma.section.createMany({
    data: [
      { id: `${eventId}-vip:ALL`, eventId, tierId: `${eventId}-vip`, code: "VIP", name: "VIP" },
      { id: `${eventId}-fr:ALL`, eventId, tierId: `${eventId}-fr`, code: "FR", name: "Front Row" },
    ],
  });
  const make = (tier: "vip" | "fr", code: string, n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `${eventId}-${tier}:${i + 1}`,
      eventId,
      tierId: `${eventId}-${tier}`,
      sectionId: `${eventId}-${tier}:ALL`,
      label: `${code}-${String(i + 1).padStart(2, "0")}`,
      number: i + 1,
    }));
  const vip = make("vip", "VIP", vipSeats);
  const fr = make("fr", "FR", frSeats);
  await prisma.seat.createMany({ data: [...vip, ...fr] });

  return {
    eventId,
    vipPrice,
    frPrice,
    vip: vip.map((s) => s.id),
    fr: fr.map((s) => s.id),
    cleanup: async () => {
      await prisma.booking.deleteMany({ where: { eventId } }); // cascades BookingSeat
      await prisma.event.delete({ where: { id: eventId } }); // cascades tiers, sections, seats
    },
  };
}

export const seatRow = (id: string) => prisma.seat.findUniqueOrThrow({ where: { id } });
/** Distinct user ids per scenario, so one test's winner does not get HOLD_EXISTS in the next. */
export const users = (n: number, prefix = "u") => Array.from({ length: n }, (_, i) => `${prefix}-${i + 1}`);
