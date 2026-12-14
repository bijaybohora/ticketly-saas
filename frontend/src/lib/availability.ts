/**
 * How full a section, tier or event is. The backend sends raw counts; the UI turns them into a
 * level so thresholds can be tuned without an API change.
 */
export type AvailabilityLevel = 'ok' | 'filling' | 'almost' | 'sold'

export const FILLING_FAST_RATIO = 0.35
export const ALMOST_GONE_RATIO = 0.1

export function getAvailabilityLevel(available: number, total: number): AvailabilityLevel {
  if (available <= 0) return 'sold'
  const ratio = available / total
  if (ratio <= ALMOST_GONE_RATIO) return 'almost'
  if (ratio <= FILLING_FAST_RATIO) return 'filling'
  return 'ok'
}

export const AVAILABILITY_LABEL: Record<AvailabilityLevel, string> = {
  ok: 'Available',
  filling: 'Filling fast',
  almost: 'Almost gone',
  sold: 'Sold out',
}

/** Colours per level (SVG maps use the raw values; badges use Tailwind classes). */
export const LEVEL_COLORS: Record<AvailabilityLevel, { stroke: string; fill: string | null; text: string; badge: string }> = {
  ok: { stroke: '#34c759', fill: null, text: '#1e8e3e', badge: 'bg-ok-soft text-ok-ink' },
  filling: { stroke: '#ffcc00', fill: '#fff9e0', text: '#8a6500', badge: 'bg-warn-soft text-warn-ink' },
  almost: { stroke: '#ff9500', fill: '#fff1de', text: '#b35f00', badge: 'bg-hot-soft text-hot-ink' },
  sold: { stroke: '#ff3b30', fill: '#ffebe9', text: '#d70015', badge: 'bg-bad-soft text-bad-ink' },
}

/** Light blue tints for tier bands on the venue map, best tier first. */
export const TIER_TINTS = ['#cfe3ff', '#dcebff', '#e8f2ff', '#f1f7ff']
