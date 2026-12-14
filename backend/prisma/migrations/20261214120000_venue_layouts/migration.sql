-- Venue layouts: events get a category and a layout, tiers are split into sections, seats get a
-- section, row and number, and bookings point at their event.
--
-- The new NOT NULL columns cannot be added to old rows, and the only data so far is the demo seed,
-- so it is cleared first. Run `yarn db:seed` afterwards.
TRUNCATE TABLE "BookingSeat", "Booking", "Seat", "Tier", "Event" CASCADE;

-- CreateEnum
CREATE TYPE "EventCategory" AS ENUM ('CONCERT', 'SPORTS', 'THEATRE');

-- CreateEnum
CREATE TYPE "VenueLayout" AS ENUM ('FLAT', 'AUDITORIUM', 'STADIUM');

-- DropIndex
DROP INDEX "Seat_tierId_label_key";

-- DropIndex
DROP INDEX "Seat_tierId_status_idx";

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "eventId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "category" "EventCategory" NOT NULL,
ADD COLUMN     "layout" "VenueLayout" NOT NULL;

-- AlterTable
ALTER TABLE "Seat" ADD COLUMN     "eventId" TEXT NOT NULL,
ADD COLUMN     "number" INTEGER NOT NULL,
ADD COLUMN     "row" TEXT,
ADD COLUMN     "sectionId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "Section" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "tierId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "rows" INTEGER,
    "seatsPerRow" INTEGER,
    "shape" JSONB,
    CONSTRAINT "Section_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Section_eventId_idx" ON "Section"("eventId");

-- CreateIndex
CREATE INDEX "Section_tierId_idx" ON "Section"("tierId");

-- CreateIndex
CREATE UNIQUE INDEX "Section_eventId_code_key" ON "Section"("eventId", "code");

-- CreateIndex
CREATE INDEX "Booking_userId_createdAt_idx" ON "Booking"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Seat_sectionId_status_idx" ON "Seat"("sectionId", "status");

-- CreateIndex
CREATE INDEX "Seat_eventId_heldBy_idx" ON "Seat"("eventId", "heldBy");

-- CreateIndex
CREATE UNIQUE INDEX "Seat_eventId_label_key" ON "Seat"("eventId", "label");

-- AddForeignKey
ALTER TABLE "Section" ADD CONSTRAINT "Section_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Section" ADD CONSTRAINT "Section_tierId_fkey" FOREIGN KEY ("tierId") REFERENCES "Tier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seat" ADD CONSTRAINT "Seat_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seat" ADD CONSTRAINT "Seat_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Rules Prisma cannot express. They make impossible seat states unwritable, so a bug in the
-- hold / pay code fails loudly instead of silently double-booking.

-- A HELD seat always says who holds it and until when; an AVAILABLE seat carries no holder.
-- (BOOKED keeps heldBy as the buyer and clears the expiry.)
ALTER TABLE "Seat" ADD CONSTRAINT "Seat_status_fields_check" CHECK (
  ("status" = 'AVAILABLE' AND "heldBy" IS NULL AND "holdExpiresAt" IS NULL)
  OR ("status" = 'HELD' AND "heldBy" IS NOT NULL AND "holdExpiresAt" IS NOT NULL)
  OR ("status" = 'BOOKED' AND "holdExpiresAt" IS NULL)
);

-- Money is never negative.
ALTER TABLE "Tier" ADD CONSTRAINT "Tier_priceCents_check" CHECK ("priceCents" >= 0);
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_totalCents_check" CHECK ("totalCents" >= 0);
ALTER TABLE "BookingSeat" ADD CONSTRAINT "BookingSeat_priceCents_check" CHECK ("priceCents" >= 0);
