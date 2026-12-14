import { motion } from 'motion/react'
import type { EventCategory } from '@/api/types.ts'
import { CategoryIcon } from '@/components/domain/CategoryIcon.tsx'
import { LevelBadge } from '@/components/domain/LevelBadge.tsx'
import type { AvailabilityLevel } from '@/domain/availability.ts'
import { cn } from '@/lib/cn.ts'

const GRADIENT: Record<EventCategory, string> = {
  CONCERT: 'from-[#dbeaff] to-[#f3f8ff]',
  SPORTS: 'from-[#cfe3ff] to-[#eef5ff]',
  THEATRE: 'from-[#e3efff] to-[#f7faff]',
}

interface Props {
  category: EventCategory
  level: AvailabilityLevel
  availabilityLabel: string
}

/** Top half of an event tile: soft gradient, category icon, availability badge. Greys out when sold out. */
export function EventCardVisual({ category, level, availabilityLabel }: Props) {
  return (
    <div className={cn('relative flex h-44 items-center justify-center bg-gradient-to-br', GRADIENT[category], level === 'sold' && 'grayscale')}>
      <motion.span whileHover={{ scale: 1.08, rotate: -4 }} className="flex h-20 w-20 items-center justify-center rounded-[26px] bg-white/80 text-accent shadow-card backdrop-blur">
        <CategoryIcon category={category} className="h-9 w-9" strokeWidth={1.6} />
      </motion.span>
      <div className="absolute right-4 top-4">
        <LevelBadge level={level}>{availabilityLabel}</LevelBadge>
      </div>
    </div>
  )
}
