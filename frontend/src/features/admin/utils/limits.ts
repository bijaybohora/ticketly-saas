/** Mirrors `LIMITS` in backend/src/services/admin.ts. The server stays the authority; this only gives earlier feedback. */
export const LIMITS = {
  maxTiers: 8,
  maxSectionsPerTier: 12,
  maxRows: 26,
  maxSeatsPerRow: 40,
  maxFlatSeats: 2000,
  maxSeatsPerEvent: 5000,
  maxPriceCents: 100_000_000,
} as const
