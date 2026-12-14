import { useMemo } from 'react'
import type { SelectedSeat } from '@/state/selection.ts'

/** How many of the selected seats sit in each section, keyed by section id. */
export function useSelectedCountBySection(seats: SelectedSeat[]): Map<string, number> {
  return useMemo(() => {
    const counts = new Map<string, number>()
    for (const s of seats) counts.set(s.sectionId, (counts.get(s.sectionId) ?? 0) + 1)
    return counts
  }, [seats])
}
