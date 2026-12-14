import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db.js";
import { AppError } from "../errors.js";
import * as catalog from "./catalog.js";
import type { CreateEventRequest, CreateSectionRequest, CreateTierRequest, EventDetail, VenueLayout } from "../types.js";

/**
 * Admin: create an event (event + tiers + sections + seats) in one transaction.
 *
 * DEMO ONLY: there is no authentication or authorization on this endpoint. A real system would put
 * it behind an admin role (and audit who created what). See the enhancement list below.
 *
 * Everything the UI needs for the seat map is generated here, so the admin only describes the venue
 * in plain terms (tiers, sections, rows, seats per row). The generated rows follow exactly the same
 * id and label conventions as `prisma/seed.ts`, so the booking code treats seeded and created
 * events identically. All seats start AVAILABLE.
 *
 * Possible schema / product enhancements (deliberately NOT done, to keep the assessment focused;
 * each needs a migration):
 *   - Event: description, imageUrl (banner), doorsOpenAt, timezone (IANA) next to the UTC startsAt,
 *     currency (ISO 4217) instead of the fixed USD, status DRAFT | PUBLISHED | CANCELLED so an event
 *     can be prepared before it is visible, saleStartsAt / saleEndsAt, maxSeatsPerBooking,
 *     createdBy / updatedAt for auditing, soft delete instead of cascading deletes.
 *   - Tier: description (what is included), per-tier sale window, per-tier hold length.
 *   - Section: accessibility flag (wheelchair seats), explicit per-row seat counts for irregular
 *     blocks, a drawn polygon instead of the generated ring segment.
 *   - Seat: initial status (e.g. blocked / reserved for sponsors) instead of always AVAILABLE.
 *   - API: PUT/PATCH to edit an event (only safe while no seat is held or booked), DELETE, and
 *     bulk seat import from CSV.
 */

/* ---------- validation ---------- */

export const LIMITS = {
  maxTiers: 8,
  maxSectionsPerTier: 12,
  maxRows: 26, // row labels are single letters A-Z
  maxSeatsPerRow: 40,
  maxFlatSeats: 2000,
  maxSeatsPerEvent: 5000,
  maxPriceCents: 100_000_000, // 1,000,000 USD
} as const;

const code = z
  .string("Code must be text.")
  .trim()
  .regex(/^[A-Za-z0-9]{1,6}$/, "Codes are 1 to 6 letters or digits.");

const text = (label: string, max: number) =>
  z.string(`${label} is required.`).trim().min(1, `${label} is required.`).max(max, `${label} is too long (max ${max} characters).`);

const count = (label: string, max: number) =>
  z
    .number(`${label} must be a number.`)
    .int(`${label} must be a whole number.`)
    .min(1, `${label} must be at least 1.`)
    .max(max, `${label} can be at most ${max}.`);

const sectionBody = z.object({
  name: text("Section name", 60),
  rows: count("Rows", LIMITS.maxRows),
  seatsPerRow: count("Seats per row", LIMITS.maxSeatsPerRow),
  code: code.optional(),
});

const tierBody = z.object({
  name: text("Tier name", 60),
  priceCents: count("Price", LIMITS.maxPriceCents),
  seats: count("Seats", LIMITS.maxFlatSeats).optional(),
  sections: z.array(sectionBody).min(1, "Add at least one section.").max(LIMITS.maxSectionsPerTier, `A tier can have at most ${LIMITS.maxSectionsPerTier} sections.`).optional(),
  code: code.optional(),
});

export const createEventBody = z
  .object({
    id: z
      .string()
      .trim()
      .regex(/^[a-z0-9][a-z0-9-]{1,47}$/, "Event id must be 2 to 48 lowercase letters, digits or dashes.")
      .optional(),
    name: text("Name", 120),
    venue: text("Venue", 120),
    startsAt: z.iso.datetime({ offset: true, error: "Start time must be a valid date and time." }),
    category: z.enum(["CONCERT", "SPORTS", "THEATRE"], "Choose a category."),
    layout: z.enum(["FLAT", "AUDITORIUM", "STADIUM"], "Choose a layout."),
    tiers: z.array(tierBody, "Add at least one tier.").min(1, "Add at least one tier.").max(LIMITS.maxTiers, `An event can have at most ${LIMITS.maxTiers} tiers.`),
  })
  .superRefine((e, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });

    if (Date.parse(e.startsAt) <= Date.now()) fail("Start time must be in the future.");

    const names = new Set<string>();
    let seatTotal = 0;
    for (const t of e.tiers) {
      const key = t.name.toLowerCase();
      if (names.has(key)) fail(`Tier name "${t.name}" is used twice.`);
      names.add(key);

      if (e.layout === "FLAT") {
        if (t.seats === undefined) fail(`Tier "${t.name}" needs a seat count.`);
        if (t.sections) fail(`Tier "${t.name}": sections are only for stadium and auditorium layouts.`);
        seatTotal += t.seats ?? 0;
      } else {
        if (!t.sections) fail(`Tier "${t.name}" needs at least one section.`);
        if (t.seats !== undefined) fail(`Tier "${t.name}": a plain seat count is only for flat layouts.`);
        seatTotal += (t.sections ?? []).reduce((a, s) => a + s.rows * s.seatsPerRow, 0);
      }
    }
    if (seatTotal > LIMITS.maxSeatsPerEvent) fail(`An event can have at most ${LIMITS.maxSeatsPerEvent} seats (this one has ${seatTotal}).`);
  });

/* ---------- id, code and map-shape generation (pure, unit-testable) ---------- */

export function slugify(input: string, max = 32): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/, "");
}

/** Short upper-case label from a name: initials of several words ("Front Row" -> FR), else the first 3 letters. */
export function deriveCode(name: string): string {
  const words = name.normalize("NFKD").replace(/[^A-Za-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const raw = words.length > 1 ? words.map((w) => w[0]).join("") : (words[0] ?? "X").slice(0, 3);
  return raw.slice(0, 6).toUpperCase();
}

/** Hands out codes that are unique within the event. Explicit codes that clash are an error; derived ones get a number. */
class CodeBook {
  private readonly used = new Set<string>();

  explicit(c: string, what: string): string {
    const up = c.toUpperCase();
    if (this.used.has(up)) throw new AppError(400, "VALIDATION_ERROR", `Code "${up}" is used twice (${what}). Codes must be unique within an event.`);
    this.used.add(up);
    return up;
  }

  derived(name: string): string {
    const base = deriveCode(name);
    let c = base;
    for (let n = 2; this.used.has(c); n++) c = `${base.slice(0, 6 - String(n).length)}${n}`;
    this.used.add(c);
    return c;
  }
}

export interface Ring {
  innerRadius: number;
  outerRadius: number;
}

/**
 * Radii of tier `index` of `count`: tiers are stacked outward from the pitch or stage with a small gap.
 * The ends match what the seed events use and what fits each map's viewBox (see the frontend geometry).
 */
export function ringFor(layout: VenueLayout, index: number, count: number): Ring {
  const [start, end] = layout === "STADIUM" ? [150, 388] : [150, 470];
  const gap = 12;
  const band = (end - start - gap * (count - 1)) / count;
  const inner = start + index * (band + gap);
  return { innerRadius: Math.round(inner), outerRadius: Math.round(inner + band) };
}

export interface Angles {
  startAngle: number;
  endAngle: number;
}

/**
 * Angles (degrees, 0 = east, 90 = south) of section `index` of `count` within one tier.
 *  - STADIUM: sections share the full oval, the first centred on the north side, going clockwise.
 *    One section is capped at 170 degrees because the map draws arcs of less than 180.
 *  - AUDITORIUM: sections fan out below the stage between 35 and 145 degrees, left to right.
 */
export function anglesFor(layout: VenueLayout, index: number, count: number): Angles {
  if (layout === "STADIUM") {
    if (count === 1) return { startAngle: 5, endAngle: 175 };
    const step = 360 / count;
    const centre = 270 + index * step;
    return { startAngle: centre - step / 2, endAngle: centre + step / 2 };
  }
  const step = 110 / count;
  return { startAngle: 145 - (index + 1) * step, endAngle: 145 - index * step };
}

/* ---------- building the rows ---------- */

const rowLetter = (i: number) => String.fromCharCode(65 + i);

interface Built {
  tiers: Prisma.TierCreateManyInput[];
  sections: Prisma.SectionCreateManyInput[];
  seats: Prisma.SeatCreateManyInput[];
}

function buildFlatTier(eventId: string, tierId: string, t: CreateTierRequest, codes: CodeBook, out: Built) {
  const tierCode = t.code ? codes.explicit(t.code, `tier "${t.name}"`) : codes.derived(t.name);
  const sectionId = `${tierId}:ALL`;
  out.sections.push({ id: sectionId, eventId, tierId, code: tierCode, name: t.name, rows: null, seatsPerRow: null });
  for (let n = 1; n <= t.seats!; n++) {
    out.seats.push({
      id: `${tierId}:${n}`,
      eventId,
      tierId,
      sectionId,
      label: `${tierCode}-${String(n).padStart(2, "0")}`,
      row: null,
      number: n,
    });
  }
}

function buildSectionedTier(eventId: string, tierId: string, layout: VenueLayout, index: number, count: number, t: CreateTierRequest, codes: CodeBook, out: Built) {
  const ring = ringFor(layout, index, count);
  const sections = t.sections as CreateSectionRequest[];
  sections.forEach((s, k) => {
    const sectionCode = s.code ? codes.explicit(s.code, `section "${s.name}"`) : codes.derived(s.name);
    const sectionId = `${tierId}:${sectionCode}`;
    out.sections.push({
      id: sectionId,
      eventId,
      tierId,
      code: sectionCode,
      name: s.name,
      rows: s.rows,
      seatsPerRow: s.seatsPerRow,
      shape: { ...ring, ...anglesFor(layout, k, sections.length) },
    });
    for (let r = 0; r < s.rows; r++) {
      for (let n = 1; n <= s.seatsPerRow; n++) {
        const row = rowLetter(r);
        out.seats.push({ id: `${sectionId}:${row}${n}`, eventId, tierId, sectionId, label: `${sectionCode}-${row}${n}`, row, number: n });
      }
    }
  });
}

/** Pure: request -> rows to insert. Exported for tests. */
export function buildEvent(req: CreateEventRequest, eventId: string): Built {
  const out: Built = { tiers: [], sections: [], seats: [] };
  const codes = new CodeBook();
  const tierIds = new Set<string>();

  req.tiers.forEach((t, i) => {
    let tierId = `${eventId}-${slugify(t.name, 24) || "tier"}`;
    if (tierIds.has(tierId)) tierId = `${tierId}-${i + 1}`; // two names that slugify the same
    tierIds.add(tierId);

    out.tiers.push({ id: tierId, eventId, name: t.name, priceCents: t.priceCents, sortOrder: i });
    if (req.layout === "FLAT") buildFlatTier(eventId, tierId, t, codes, out);
    else buildSectionedTier(eventId, tierId, req.layout, i, req.tiers.length, t, codes, out);
  });
  return out;
}

/* ---------- the endpoint ---------- */

/** POST /api/admin/events */
export async function createEvent(req: CreateEventRequest): Promise<EventDetail> {
  const eventId = req.id ?? `${slugify(req.name) || "event"}-${randomUUID().slice(0, 6)}`;
  const built = buildEvent(req, eventId);
  const exists = new AppError(409, "EVENT_EXISTS", `An event with id "${eventId}" already exists.`);

  try {
    await prisma.$transaction(async (tx) => {
      if (await tx.event.findUnique({ where: { id: eventId }, select: { id: true } })) throw exists;
      await tx.event.create({
        data: { id: eventId, name: req.name, venue: req.venue, startsAt: new Date(req.startsAt), category: req.category, layout: req.layout },
      });
      await tx.tier.createMany({ data: built.tiers });
      await tx.section.createMany({ data: built.sections });
      await tx.seat.createMany({ data: built.seats });
    });
  } catch (err) {
    // Two admins submitting the same custom id at once: the primary key is the tie-breaker.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") throw exists;
    throw err;
  }
  return catalog.getEvent(eventId);
}
