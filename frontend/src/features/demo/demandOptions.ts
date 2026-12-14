/** Demand levels the mock server can simulate for an event. */
export const DEMAND_OPTIONS = [
  ['plenty', 'Plenty left'],
  ['filling', 'Filling fast'],
  ['almost', 'Almost gone'],
  ['sold', 'Sold out'],
  ['default', 'Default'],
] as const

export type DemandKey = (typeof DEMAND_OPTIONS)[number][0]
