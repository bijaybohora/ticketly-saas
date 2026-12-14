import type { EventCategory, SectionShape, VenueLayout } from '../api/types.ts'

export const HOLD_MINUTES = 3

/** What the seats face: a pitch for sports, a stage for everything else. */
export const focalPoint = (category: EventCategory) => (category === 'SPORTS' ? 'Pitch' : 'Stage')

/** Where sections sit on the overview map. Layout types are drawn with different geometry. */
export interface Geometry {
  viewBox: string
  /** Point at radius r (px) and angle deg (0 = east, 90 = south). */
  pos(r: number, deg: number): [number, number]
  /** SVG path for one section block (a ring sector with small gaps). */
  path(shape: SectionShape): string
}

const rad = (d: number) => (d * Math.PI) / 180
const fmt = (p: [number, number]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`

/** Seating fans out below a stage at the top. */
const auditorium: Geometry = {
  viewBox: '0 0 800 480',
  pos: (r, deg) => [400 + r * Math.cos(rad(deg)), -20 + r * Math.sin(rad(deg))],
  path(s) {
    const r1 = s.innerRadius + 3
    const r2 = s.outerRadius - 3
    const a1 = s.startAngle + 1.4
    const a2 = s.endAngle - 1.4
    return `M${fmt(this.pos(r1, a1))} L${fmt(this.pos(r2, a1))} A${r2} ${r2} 0 0 1 ${fmt(this.pos(r2, a2))} L${fmt(this.pos(r1, a2))} A${r1} ${r1} 0 0 0 ${fmt(this.pos(r1, a1))} Z`
  },
}

/** Oval rings of stands around a pitch. Rings are ellipses with aspect K. */
const K = 0.62
const stadium: Geometry = {
  viewBox: '0 0 800 580',
  pos: (r, deg) => [400 + r * Math.cos(rad(deg)), 290 + K * r * Math.sin(rad(deg))],
  path(s) {
    const r1 = s.innerRadius + 2
    const r2 = s.outerRadius - 2
    const a1 = s.startAngle + 1.6
    const a2 = s.endAngle - 1.6
    return `M${fmt(this.pos(r1, a1))} L${fmt(this.pos(r2, a1))} A${r2} ${(K * r2).toFixed(1)} 0 0 1 ${fmt(this.pos(r2, a2))} L${fmt(this.pos(r1, a2))} A${r1} ${(K * r1).toFixed(1)} 0 0 0 ${fmt(this.pos(r1, a1))} Z`
  },
}

/** FLAT venues have no overview map, so they return null. */
export function getGeometry(layout: VenueLayout): Geometry | null {
  if (layout === 'AUDITORIUM') return auditorium
  if (layout === 'STADIUM') return stadium
  return null
}
