import type { EventDetail } from '@/api/types.ts'
import { CategoryIcon } from '@/components/domain/CategoryIcon.tsx'
import { LevelBadge } from '@/components/domain/LevelBadge.tsx'
import { BackLink } from '@/components/ui/BackLink.tsx'
import { Eyebrow } from '@/components/ui/Eyebrow.tsx'
import { IconLabel } from '@/components/ui/IconLabel.tsx'
import { getAvailabilityLevel } from '@/domain/availability.ts'
import { formatEventDate } from '@/lib/format'

/** Back link, category, title, venue, date and overall availability for the event. */
export function EventHeader({ event }: { event: EventDetail }) {
  return (
    <div>
      <BackLink to="/">All events</BackLink>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow className="flex items-center gap-2">
            <CategoryIcon category={event.category} className="h-4 w-4" /> {event.category.toLowerCase()}
          </Eyebrow>
          <h1 className="mt-2 text-balance text-[34px] font-semibold leading-tight tracking-tight sm:text-[48px]">{event.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-ink-2">
            <IconLabel icon="pin">{event.venue}</IconLabel>
            <IconLabel icon="calendar">{formatEventDate(event.startsAt)}</IconLabel>
          </p>
        </div>
        <LevelBadge level={getAvailabilityLevel(event.seatsAvailable, event.seatsTotal)} className="text-sm" />
      </div>
    </div>
  )
}
