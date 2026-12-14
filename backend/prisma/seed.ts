/**
 * Demo / reviewer seed data.
 *
 * Run with `yarn db:seed`. It is safe to re-run: it WIPES all events, tiers, sections, seats and
 * bookings and recreates them, so it doubles as a "reset demo state" command.
 *
 * What it creates (catalog lives in `seed-data.ts`, identical to the frontend mock):
 *   - Himalayan Rock Festival        FLAT        VIP / Front Row / General Admission
 *   - Everest Champions Cup Final    STADIUM     4 tiers split into 10 sections around the pitch
 *   - Indie Night Live               AUDITORIUM  3 tiers split into 9 sections below the stage
 *   - Jazz Under the Himalayas       FLAT        everything sold out (to review the sold-out state)
 *
 * Seat rule (for testing the UI and concurrency): in every tier only the first
 * FREE_SEATS_PER_TIER seats are AVAILABLE; all other seats are seeded as BOOKED. This keeps
 * contention high (a few seats, many competing users) and makes the "sold out" and "someone else
 * took it" paths easy to hit. For sectioned tiers the free seats are spread across the sections
 * (one each, round robin) so the venue map shows availability in several places.
 *
 * Ids are readable and stable (event "cup", tier "cup-lb", section "cup-lb:LN", seat
 * "cup-lb:LN:A1"; FLAT tiers use section "<tierId>:ALL" and seat "<tierId>:<n>").
 * Prices are stored as integer cents (USD). The server always reads prices from here;
 * clients never send prices.
 */
import { Prisma, PrismaClient, SeatStatus } from "@prisma/client";
import { EVENTS, type EventSeed, type TierSeed } from "./seed-data.js";

const prisma = new PrismaClient();

const FREE_SEATS_PER_TIER = Number(process.env.SEED_FREE_SEATS_PER_TIER ?? 3);

const rowLetter = (i: number) => String.fromCharCode(65 + i);

interface BuiltSection {
  data: Prisma.SectionCreateManyInput;
  /** Seats in row-major order. */
  seats: Prisma.SeatCreateManyInput[];
}

/** Sections (and their seats) of one tier. A FLAT tier is one implicit section covering the tier. */
function buildSections(event: EventSeed, tier: TierSeed): BuiltSection[] {
  if (!tier.sections) {
    const id = `${tier.id}:ALL`;
    return [
      {
        data: { id, eventId: event.id, tierId: tier.id, code: tier.code, name: tier.name, rows: null, seatsPerRow: null },
        seats: Array.from({ length: tier.seats! }, (_, i) => ({
          id: `${tier.id}:${i + 1}`,
          eventId: event.id,
          tierId: tier.id,
          sectionId: id,
          label: `${tier.code}-${String(i + 1).padStart(2, "0")}`,
          row: null,
          number: i + 1,
        })),
      },
    ];
  }

  return tier.sections.map((s) => {
    const id = `${tier.id}:${s.code}`;
    const seats: Prisma.SeatCreateManyInput[] = [];
    for (let r = 0; r < s.rows; r++) {
      for (let n = 1; n <= s.seatsPerRow; n++) {
        const row = rowLetter(r);
        seats.push({
          id: `${id}:${row}${n}`,
          eventId: event.id,
          tierId: tier.id,
          sectionId: id,
          label: `${s.code}-${row}${n}`,
          row,
          number: n,
        });
      }
    }
    const [innerRadius, outerRadius] = tier.ring!;
    return {
      data: {
        id,
        eventId: event.id,
        tierId: tier.id,
        code: s.code,
        name: s.name,
        rows: s.rows,
        seatsPerRow: s.seatsPerRow,
        shape: { innerRadius, outerRadius, ...s.shape },
      },
      seats,
    };
  });
}

/** Which seats of a tier start AVAILABLE: spread across sections, near the middle of a row. */
function pickFreeSeatIds(sections: BuiltSection[]): Set<string> {
  const free = new Set<string>();
  for (let j = 0; j < FREE_SEATS_PER_TIER; j++) {
    const sec = sections[j % sections.length];
    const { rows, seatsPerRow } = sec.data;
    if (rows == null || seatsPerRow == null) {
      free.add(sec.seats[j].id as string); // FLAT: the first seats
      continue;
    }
    const row = Math.min(1 + Math.floor(j / sections.length), rows - 1);
    let col = Math.floor(seatsPerRow / 2);
    let seat = sec.seats[row * seatsPerRow + (col % seatsPerRow)];
    while (free.has(seat.id as string)) seat = sec.seats[row * seatsPerRow + (++col % seatsPerRow)];
    free.add(seat.id as string);
  }
  return free;
}

async function main() {
  // Wipe in dependency order. Events cascade to tiers, sections and seats.
  await prisma.bookingSeat.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();

  const dayMs = 24 * 60 * 60 * 1000;

  for (const [eventIndex, e] of EVENTS.entries()) {
    const startsAt = new Date(Date.now() + e.daysFromNow * dayMs);
    startsAt.setHours(19, 30, 0, 0);

    await prisma.event.create({
      data: { id: e.id, name: e.name, venue: e.venue, startsAt, category: e.category, layout: e.layout },
    });
    await prisma.tier.createMany({
      data: e.tiers.map((t, sortOrder) => ({ id: t.id, eventId: e.id, name: t.name, priceCents: t.priceCents, sortOrder })),
    });

    const sections: Prisma.SectionCreateManyInput[] = [];
    const seats: Prisma.SeatCreateManyInput[] = [];
    for (const tier of e.tiers) {
      const built = buildSections(e, tier);
      const free = e.soldOut ? new Set<string>() : pickFreeSeatIds(built);
      for (const sec of built) {
        sections.push(sec.data);
        for (const seat of sec.seats) {
          seats.push({ ...seat, status: free.has(seat.id as string) ? SeatStatus.AVAILABLE : SeatStatus.BOOKED });
        }
      }
    }
    await prisma.section.createMany({ data: sections });
    await prisma.seat.createMany({ data: seats });

    console.log(`Seeded event ${eventIndex + 1}/${EVENTS.length}: ${e.name} (${e.layout}, ${sections.length} sections, ${seats.length} seats)`);
  }

  const [events, tiers, sections, seats, available] = await Promise.all([
    prisma.event.count(),
    prisma.tier.count(),
    prisma.section.count(),
    prisma.seat.count(),
    prisma.seat.count({ where: { status: SeatStatus.AVAILABLE } }),
  ]);
  console.log(
    `Done: ${events} events, ${tiers} tiers, ${sections} sections, ${seats} seats (${available} available, ${seats - available} booked).`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
