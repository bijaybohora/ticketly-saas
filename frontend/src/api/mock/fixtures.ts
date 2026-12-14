/**
 * Mock catalog. Mirrors what the backend seed (`backend/prisma/seed.ts`) will contain once it
 * is updated for venue layouts: same events, tiers, prices (integer cents, USD) and the same rule
 * that only FREE_SEATS_PER_TIER seats per tier start AVAILABLE (the rest are BOOKED).
 *
 * "Jazz Under the Stars" is mock-only so the sold-out state is always reviewable.
 */
import type { EventCategory, SectionShape, VenueLayout } from '../types.ts'

export const FREE_SEATS_PER_TIER = 3
export const HOLD_DURATION_MS = 3 * 60 * 1000

export interface SectionFixture {
  code: string
  name: string
  rows: number
  seatsPerRow: number
  shape: Omit<SectionShape, 'innerRadius' | 'outerRadius'>
}

export interface TierFixture {
  id: string
  name: string
  code: string
  priceCents: number
  /** FLAT layouts: a single plain grid of this many seats. */
  seats?: number
  /** AUDITORIUM / STADIUM layouts: seating split into sections placed on a ring band. */
  ring?: [innerRadius: number, outerRadius: number]
  sections?: SectionFixture[]
}

export interface EventFixture {
  id: string
  name: string
  venue: string
  daysFromNow: number
  category: EventCategory
  layout: VenueLayout
  /** Mock-only: seed every seat as BOOKED. */
  soldOut?: boolean
  tiers: TierFixture[]
}

const angles = (start: number, end: number) => ({ startAngle: start, endAngle: end })

export const EVENT_FIXTURES: EventFixture[] = [
  {
    // Matches the assignment: VIP $100, Front Row $50, GA $10.
    id: 'rock',
    name: 'Himalayan Rock Festival',
    venue: 'Dasarath Rangasala, Kathmandu',
    daysFromNow: 30,
    category: 'CONCERT',
    layout: 'FLAT',
    tiers: [
      { id: 'rock-vip', name: 'VIP', code: 'VIP', priceCents: 10_000, seats: 20 },
      { id: 'rock-fr', name: 'Front Row', code: 'FR', priceCents: 5_000, seats: 40 },
      { id: 'rock-ga', name: 'General Admission', code: 'GA', priceCents: 1_000, seats: 100 },
    ],
  },
  {
    // Angles: 0 = east, 90 = south, 270 = north. Ring radii are distances from the pitch centre.
    id: 'cup',
    name: 'Everest Champions Cup Final',
    venue: 'Pokhara Rangasala, Pokhara',
    daysFromNow: 45,
    category: 'SPORTS',
    layout: 'STADIUM',
    tiers: [
      {
        id: 'cup-box', name: 'Executive Box', code: 'BOX', priceCents: 25_000, ring: [150, 190],
        sections: [
          { code: 'BN', name: 'Executive Box North', rows: 2, seatsPerRow: 3, shape: angles(245, 295) },
          { code: 'BS', name: 'Executive Box South', rows: 2, seatsPerRow: 3, shape: angles(65, 115) },
        ],
      },
      {
        id: 'cup-lb', name: 'Lower Bowl', code: 'LB', priceCents: 9_000, ring: [204, 262],
        sections: [
          { code: 'LN', name: 'Lower Bowl North', rows: 3, seatsPerRow: 6, shape: angles(235, 305) },
          { code: 'LE', name: 'Lower Bowl East', rows: 3, seatsPerRow: 4, shape: angles(-55, 55) },
          { code: 'LS', name: 'Lower Bowl South', rows: 3, seatsPerRow: 6, shape: angles(55, 125) },
          { code: 'LW', name: 'Lower Bowl West', rows: 3, seatsPerRow: 4, shape: angles(125, 235) },
        ],
      },
      {
        id: 'cup-ub', name: 'Upper Bowl', code: 'UB', priceCents: 4_500, ring: [276, 334],
        sections: [
          { code: 'UN', name: 'Upper Bowl North', rows: 4, seatsPerRow: 6, shape: angles(235, 305) },
          { code: 'UE', name: 'Upper Bowl East', rows: 4, seatsPerRow: 4, shape: angles(-55, 55) },
          { code: 'US', name: 'Upper Bowl South', rows: 4, seatsPerRow: 6, shape: angles(55, 125) },
          { code: 'UW', name: 'Upper Bowl West', rows: 4, seatsPerRow: 4, shape: angles(125, 235) },
        ],
      },
      {
        id: 'cup-fs', name: 'Family Stand', code: 'FS', priceCents: 2_500, ring: [348, 388],
        sections: [
          { code: 'FE', name: 'Family Stand East', rows: 4, seatsPerRow: 5, shape: angles(-40, 40) },
          { code: 'FW', name: 'Family Stand West', rows: 4, seatsPerRow: 5, shape: angles(140, 220) },
        ],
      },
    ],
  },
  {
    // Angles fan out below the stage at the top (35 = right side, 145 = left side).
    id: 'indie',
    name: 'Indie Night Live',
    venue: 'Rastriya Naach Ghar, Kathmandu',
    daysFromNow: 60,
    category: 'THEATRE',
    layout: 'AUDITORIUM',
    tiers: [
      {
        id: 'indie-orc', name: 'Orchestra', code: 'ORC', priceCents: 9_000, ring: [150, 290],
        sections: [
          { code: 'OL', name: 'Orchestra Left', rows: 6, seatsPerRow: 5, shape: angles(110, 145) },
          { code: 'OC', name: 'Orchestra Center', rows: 6, seatsPerRow: 8, shape: angles(70, 110) },
          { code: 'OR', name: 'Orchestra Right', rows: 6, seatsPerRow: 5, shape: angles(35, 70) },
        ],
      },
      {
        id: 'indie-mez', name: 'Mezzanine', code: 'MEZ', priceCents: 6_000, ring: [305, 385],
        sections: [
          { code: 'ML', name: 'Mezzanine Left', rows: 4, seatsPerRow: 4, shape: angles(110, 145) },
          { code: 'MC', name: 'Mezzanine Center', rows: 4, seatsPerRow: 8, shape: angles(70, 110) },
          { code: 'MR', name: 'Mezzanine Right', rows: 4, seatsPerRow: 4, shape: angles(35, 70) },
        ],
      },
      {
        id: 'indie-bal', name: 'Balcony', code: 'BAL', priceCents: 3_500, ring: [400, 470],
        sections: [
          { code: 'BL', name: 'Balcony Left', rows: 3, seatsPerRow: 5, shape: angles(110, 145) },
          { code: 'BC', name: 'Balcony Center', rows: 3, seatsPerRow: 10, shape: angles(70, 110) },
          { code: 'BR', name: 'Balcony Right', rows: 3, seatsPerRow: 5, shape: angles(35, 70) },
        ],
      },
    ],
  },
  {
    id: 'jazz',
    name: 'Jazz Under the Himalayas',
    venue: 'Patan Durbar Square, Lalitpur',
    daysFromNow: 20,
    category: 'CONCERT',
    layout: 'FLAT',
    soldOut: true,
    tiers: [
      { id: 'jazz-pre', name: 'Premium', code: 'PRE', priceCents: 12_000, seats: 16 },
      { id: 'jazz-std', name: 'Standard', code: 'STD', priceCents: 6_000, seats: 40 },
    ],
  },
]
