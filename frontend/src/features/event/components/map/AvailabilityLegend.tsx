import { AVAILABILITY_LABEL, LEVEL_COLORS, type AvailabilityLevel } from '@/domain/availability.ts'

const LEVELS: AvailabilityLevel[] = ['ok', 'filling', 'almost', 'sold']

/** Key to the section outline colours on the venue map. */
export function AvailabilityLegend() {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-hairline pt-4">
      {LEVELS.map((k) => (
        <span key={k} className="flex items-center gap-2 text-xs text-ink-2">
          <span className="h-3.5 w-3.5 rounded-[5px] border-2 bg-white" style={{ borderColor: LEVEL_COLORS[k].stroke, background: LEVEL_COLORS[k].fill ?? '#fff', borderStyle: k === 'sold' ? 'dashed' : 'solid' }} />
          {AVAILABILITY_LABEL[k]}
        </span>
      ))}
    </div>
  )
}
