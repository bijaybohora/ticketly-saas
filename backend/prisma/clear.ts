/**
 * Empties the database: deletes every booking, event, tier, section and seat.
 * Run with `yarn db:clear` (empty DB, to see how the UI handles "no data")
 * or `yarn db:reseed` (empty DB, then seed the demo data again).
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Dependency order. Events cascade to tiers, sections and seats.
  const [bookingSeats, bookings, events] = await prisma.$transaction([
    prisma.bookingSeat.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.event.deleteMany(),
  ]);
  console.log(`Cleared database: ${events.count} events (with tiers, sections, seats), ${bookings.count} bookings, ${bookingSeats.count} booking seats.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
