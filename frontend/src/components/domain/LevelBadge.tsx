import type { ReactNode } from 'react'
import { AVAILABILITY_LABEL, LEVEL_COLORS, type AvailabilityLevel } from '@/domain/availability.ts'
import { cn } from '@/lib/cn.ts'

/** Colour-coded availability pill: Available, Filling fast, Almost gone, Sold out. */
export function LevelBadge({ level, children, className }: { level: AvailabilityLevel; children?: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', LEVEL_COLORS[level].badge, className)}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: LEVEL_COLORS[level].stroke }} />
      {children ?? AVAILABILITY_LABEL[level]}
    </span>
  )
}
