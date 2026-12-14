import { formatEventDate } from '@/lib/format'

/** "Venue · Fri, Jan 5 · 7:30 PM". Renders a blank line while the event is still loading. */
export function VenueDateLine({ venue, startsAt, className }: { venue?: string; startsAt?: string; className?: string }) {
  return <p className={className}>{venue !== undefined && startsAt !== undefined ? `${venue} · ${formatEventDate(startsAt)}` : ' '}</p>
}
