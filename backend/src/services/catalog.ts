import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";
import { AppError } from "../errors.js";
import { NOW, SEAT_IS_AVAILABLE } from "../sql.js";
import type { EventDetail, EventSummary, Seat, SeatMap, SeatStatus, Section, SectionShape, Tier } from "../types.js";

interface Count {
  key: string;
  available: number;
  total: number;
}

/**
 * Seats available / total per tier or per section: one GROUP BY, no per-seat rows.
 * This is what keeps the event list and venue map cheap to poll.
 */
async function countSeats(eventIds: string[], by: "tierId" | "sectionId"): Promise<Map<string, Count>> {
  const column = Prisma.raw(`s."${by}"`);
  const rows = await prisma.$queryRaw<Count[]>`
    SELECT ${column} AS key,
           COUNT(*) FILTER (WHERE ${SEAT_IS_AVAILABLE})::int AS available,
           COUNT(*)::int AS total
    FROM "Seat" s
    WHERE s."eventId" = ANY(${eventIds}::text[])
    GROUP BY ${column}`;
  return new Map(rows.map((r) => [r.key, r]));
}

const zero = { available: 0, total: 0 };

function toTier(t: { id: string; name: string; priceCents: number; sortOrder: number }, c?: Count): Tier {
  return { id: t.id, name: t.name, priceCents: t.priceCents, sortOrder: t.sortOrder, seatsAvailable: (c ?? zero).available, seatsTotal: (c ?? zero).total };
}

type EventRow = Prisma.EventGetPayload<{ include: { tiers: true } }>;

function toSummary(e: EventRow, tiers: Tier[]): EventSummary {
  return {
    id: e.id,
    name: e.name,
    venue: e.venue,
    startsAt: e.startsAt.toISOString(),
    category: e.category,
    layout: e.layout,
    fromPriceCents: tiers.length ? Math.min(...tiers.map((t) => t.priceCents)) : 0,
    tiers,
    seatsAvailable: tiers.reduce((a, t) => a + t.seatsAvailable, 0),
    seatsTotal: tiers.reduce((a, t) => a + t.seatsTotal, 0),
  };
}

const byTierOrder = { tiers: { orderBy: { sortOrder: "asc" as const } } };

/** GET /api/events */
export async function listEvents(): Promise<EventSummary[]> {
  const events = await prisma.event.findMany({ include: byTierOrder, orderBy: { startsAt: "asc" } });
  const counts = await countSeats(events.map((e) => e.id), "tierId");
  return events.map((e) => toSummary(e, e.tiers.map((t) => toTier(t, counts.get(t.id)))));
}

/** GET /api/events/:eventId. Venue map: event, tiers and sections with live counts (no seats). */
export async function getEvent(eventId: string): Promise<EventDetail> {
  const event = await prisma.event.findUnique({ where: { id: eventId }, include: byTierOrder });
  if (!event) throw new AppError(404, "EVENT_NOT_FOUND", "Event not found.");

  const [sections, counts] = await Promise.all([
    prisma.section.findMany({ where: { eventId }, include: { tier: { select: { sortOrder: true } } } }),
    countSeats([eventId], "sectionId"),
  ]);
  sections.sort((a, b) => a.tier.sortOrder - b.tier.sortOrder || a.code.localeCompare(b.code));

  const dtoSections: Section[] = sections.map((s) => ({
    id: s.id,
    tierId: s.tierId,
    code: s.code,
    name: s.name,
    rows: s.rows,
    seatsPerRow: s.seatsPerRow,
    shape: s.shape as SectionShape | null,
    seatsAvailable: (counts.get(s.id) ?? zero).available,
    seatsTotal: (counts.get(s.id) ?? zero).total,
  }));

  // Tier counts are the sum of their sections, so one query serves both levels.
  const tiers = event.tiers.map((t) => {
    const own = dtoSections.filter((s) => s.tierId === t.id);
    return toTier(t, { key: t.id, available: own.reduce((a, s) => a + s.seatsAvailable, 0), total: own.reduce((a, s) => a + s.seatsTotal, 0) });
  });
  return { ...toSummary(event, tiers), sections: dtoSections };
}

/**
 * GET /api/events/:eventId/sections/:sectionId/seats
 * Status is relative to the caller, so other users' ids never leave the server.
 */
export async function getSeats(userId: string, eventId: string, sectionId: string): Promise<SeatMap> {
  const section = await prisma.section.findFirst({ where: { id: sectionId, eventId }, select: { id: true } });
  if (!section) throw new AppError(404, "SECTION_NOT_FOUND", "Section not found.");

  const seats = await prisma.$queryRaw<Seat[]>`
    SELECT s.id, s.label, s."sectionId", s.row, s.number,
      (CASE
        WHEN s.status = 'BOOKED' THEN 'BOOKED'
        WHEN s.status = 'HELD' AND s."holdExpiresAt" > ${NOW}
          THEN CASE WHEN s."heldBy" = ${userId} THEN 'HELD_BY_ME' ELSE 'HELD_BY_OTHER' END
        ELSE 'AVAILABLE'
      END)::text AS status
    FROM "Seat" s
    WHERE s."sectionId" = ${sectionId}
    ORDER BY s.row NULLS FIRST, s.number`;
  return { eventId, sectionId, seats: seats as (Seat & { status: SeatStatus })[], asOf: new Date().toISOString() };
}
