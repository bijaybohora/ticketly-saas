import type { EventCategory } from '@/api/types.ts'

/** What the seats face: a pitch for sports, a stage for everything else. */
export const focalPoint = (category: EventCategory) => (category === 'SPORTS' ? 'Pitch' : 'Stage')
