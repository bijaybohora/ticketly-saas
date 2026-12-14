import { motion } from 'motion/react'
import type { EventDetail, Section } from '../../api/types.ts'
import { AVAILABILITY_LABEL, LEVEL_COLORS, TIER_TINTS, getAvailabilityLevel, type AvailabilityLevel } from '../../lib/availability.ts'
import { formatUsd } from '../../lib/money.ts'
import { focalPoint, getGeometry, type Geometry } from '../../lib/venue.ts'

function Backdrop({ layout, label }: { layout: EventDetail['layout']; label: string }) {
  const text = label.toUpperCase()
  if (layout === 'AUDITORIUM') {
    return (
      <>
        <path d="M310 0 H490 L520 58 Q400 74 280 58 Z" fill="#0071e3" />
        <text x="400" y="36" textAnchor="middle" fontSize="13" fontWeight="600" letterSpacing="6" fill="#fff">{text}</text>
      </>
    )
  }
  return (
    <>
      <ellipse cx="400" cy="290" rx="140" ry="87" fill="#e9f8ee" stroke="#b9e8c7" strokeWidth="2" />
      <g fill="none" stroke="#7fd69a" strokeWidth="1.5">
        <rect x="318" y="244" width="164" height="92" rx="4" />
        <line x1="400" y1="244" x2="400" y2="336" />
        <circle cx="400" cy="290" r="16" />
        <rect x="318" y="270" width="22" height="40" />
        <rect x="460" y="270" width="22" height="40" />
      </g>
      <text x="400" y="294" textAnchor="middle" fontSize="12" fontWeight="600" letterSpacing="4" fill="#1e8e3e" opacity="0.7">{text}</text>
    </>
  )
}

function SectionBlock({ section, geometry, event, selectedCount, index, onOpen }: { section: Section; geometry: Geometry; event: EventDetail; selectedCount: number; index: number; onOpen: (id: string) => void }) {
  const shape = section.shape!
  const level: AvailabilityLevel = getAvailabilityLevel(section.seatsAvailable, section.seatsTotal)
  const colors = LEVEL_COLORS[level]
  const tier = event.tiers.find((t) => t.id === section.tierId)!
  const mid = geometry.pos((shape.innerRadius + shape.outerRadius) / 2, (shape.startAngle + shape.endAngle) / 2)
  const badge = geometry.pos(shape.innerRadius + 14, (shape.startAngle + shape.endAngle) / 2)
  const compact = shape.outerRadius - shape.innerRadius < 45
  const sold = level === 'sold'
  const open = () => onOpen(section.id)
  return (
    <motion.g
      className="sec"
      role="button"
      tabIndex={0}
      aria-label={`${section.name}, ${AVAILABILITY_LABEL[level]}, ${section.seatsAvailable} seats available, ${formatUsd(tier.priceCents)} each`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          open()
        }
      }}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.025 * index, type: 'spring', stiffness: 300, damping: 26 }}
      style={{ transformOrigin: `${mid[0]}px ${mid[1]}px` }}
    >
      <path d={geometry.path(shape)} fill={colors.fill ?? TIER_TINTS[tier.sortOrder % TIER_TINTS.length]} stroke={colors.stroke} strokeWidth={level === 'ok' ? 2 : 2.5} strokeDasharray={sold ? '5 3' : undefined} />
      {compact ? (
        <text x={mid[0]} y={mid[1] + 4} textAnchor="middle" fontSize="11" fontWeight="600" fill={colors.text}>{section.code} · {sold ? 'sold' : section.seatsAvailable}</text>
      ) : (
        <>
          <text x={mid[0]} y={mid[1] - 2} textAnchor="middle" fontSize="14" fontWeight="700" fill={sold ? colors.text : '#1d1d1f'}>{section.code}</text>
          <text x={mid[0]} y={mid[1] + 13} textAnchor="middle" fontSize="11" fontWeight="600" fill={colors.text}>{sold ? 'sold out' : `${section.seatsAvailable} left`}</text>
        </>
      )}
      {selectedCount > 0 && (
        <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }} style={{ transformOrigin: `${badge[0]}px ${badge[1]}px` }}>
          <circle cx={badge[0]} cy={badge[1]} r="10" fill="#0071e3" stroke="#fff" strokeWidth="2" />
          <text x={badge[0]} y={badge[1] + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{selectedCount}</text>
        </motion.g>
      )}
    </motion.g>
  )
}

/** Schematic of the whole venue. Each section is coloured by how full it is; tap one to pick seats. */
export function VenueOverview({ event, selectedBySection, onOpenSection }: { event: EventDetail; selectedBySection: Map<string, number>; onOpenSection: (id: string) => void }) {
  const geometry = getGeometry(event.layout)!
  const focal = focalPoint(event.category)
  return (
    <div className="rounded-[28px] bg-surface p-5 sm:p-8">
      <div>
        <h2 className="text-[22px] font-semibold tracking-tight">Choose a section</h2>
        <p className="mt-1 text-[15px] text-ink-2">Tap a section to pick your seats. Colour shows how fast it is filling.</p>
      </div>
      <svg viewBox={geometry.viewBox} className="mx-auto mt-4 w-full max-w-3xl" role="group" aria-label="Venue map">
        <Backdrop layout={event.layout} label={focal} />
        {event.sections.map((s, i) => (
          <SectionBlock key={s.id} section={s} geometry={geometry} event={event} selectedCount={selectedBySection.get(s.id) ?? 0} index={i} onOpen={onOpenSection} />
        ))}
      </svg>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        {event.tiers.map((t) => (
          <span key={t.id} className="flex items-center gap-2 text-xs text-ink-2">
            <span className="h-4 w-4 rounded-[5px] ring-1 ring-black/10" style={{ background: TIER_TINTS[t.sortOrder % TIER_TINTS.length] }} />
            {t.name} <span className="font-semibold text-ink">{formatUsd(t.priceCents)}</span>
          </span>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-hairline pt-4">
        {(['ok', 'filling', 'almost', 'sold'] as const).map((k) => (
          <span key={k} className="flex items-center gap-2 text-xs text-ink-2">
            <span className="h-3.5 w-3.5 rounded-[5px] border-2 bg-white" style={{ borderColor: LEVEL_COLORS[k].stroke, background: LEVEL_COLORS[k].fill ?? '#fff', borderStyle: k === 'sold' ? 'dashed' : 'solid' }} />
            {AVAILABILITY_LABEL[k]}
          </span>
        ))}
      </div>
    </div>
  )
}
