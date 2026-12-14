import { motion } from 'motion/react'
import type { Section, Tier } from '@/api/types.ts'
import { AVAILABILITY_LABEL, LEVEL_COLORS, TIER_TINTS, getAvailabilityLevel } from '@/domain/availability.ts'
import type { Geometry } from '@/domain/venue'
import { formatUsd } from '@/lib/format'

interface Props {
  section: Section
  tier: Tier
  geometry: Geometry
  /** How many seats of this section the user has ticked. */
  selectedCount: number
  index: number
  onOpen: (sectionId: string) => void
}

/** One clickable section on the venue map, coloured by how full it is. */
export function MapSectionBlock({ section, tier, geometry, selectedCount, index, onOpen }: Props) {
  const shape = section.shape!
  const level = getAvailabilityLevel(section.seatsAvailable, section.seatsTotal)
  const colors = LEVEL_COLORS[level]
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
      {selectedCount > 0 && <SelectedCountBadge x={badge[0]} y={badge[1]} count={selectedCount} />}
    </motion.g>
  )
}

/** Blue dot on a section showing how many seats are selected in it. */
function SelectedCountBadge({ x, y, count }: { x: number; y: number; count: number }) {
  return (
    <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }} style={{ transformOrigin: `${x}px ${y}px` }}>
      <circle cx={x} cy={y} r="10" fill="#0071e3" stroke="#fff" strokeWidth="2" />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{count}</text>
    </motion.g>
  )
}
