import { AnimatePresence, motion } from 'motion/react'
import { useMemo } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCreateHold, useEvent, useHold, useReleaseHold } from '../../api/hooks.ts'
import { isApiError } from '../../api/errors.ts'
import type { EventDetail, Seat, Section } from '../../api/types.ts'
import { Icon, CATEGORY_ICON } from '../../components/ui/Icon.tsx'
import { LevelBadge } from '../../components/ui/LevelBadge.tsx'
import { Skeleton } from '../../components/ui/Skeleton.tsx'
import { QueryError } from '../../components/ui/QueryError.tsx'
import { StateMessage } from '../../components/ui/StateMessage.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { getAvailabilityLevel } from '../../lib/availability.ts'
import { formatEventDate } from '../../lib/dates.ts'
import { useSelection } from '../../state/selection.ts'
import { FlatTierGrid } from './FlatTierGrid.tsx'
import { OrderSummary } from './OrderSummary.tsx'
import { SectionView } from './SectionView.tsx'
import { VenueOverview } from './VenueOverview.tsx'

function Header({ event }: { event: EventDetail }) {
  return (
    <div>
      <Link to="/" className="inline-flex items-center gap-1 text-[15px] text-link hover:underline">
        <Icon name="chevronLeft" className="h-4 w-4" /> All events
      </Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-accent">
            <Icon name={CATEGORY_ICON[event.category]} className="h-4 w-4" /> {event.category.toLowerCase()}
          </p>
          <h1 className="mt-2 text-balance text-[34px] font-semibold leading-tight tracking-tight sm:text-[48px]">{event.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-ink-2">
            <span className="inline-flex items-center gap-1.5"><Icon name="pin" /> {event.venue}</span>
            <span className="inline-flex items-center gap-1.5"><Icon name="calendar" /> {formatEventDate(event.startsAt)}</span>
          </p>
        </div>
        <LevelBadge level={getAvailabilityLevel(event.seatsAvailable, event.seatsTotal)} className="text-sm" />
      </div>
    </div>
  )
}

/** `/events/:eventId` : pick seats, then hold them. `?section=` opens one section of the venue map. */
export function EventPage() {
  const { eventId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { data: event, isLoading, isError, error, refetch } = useEvent(eventId)
  const { data: hold, isLoading: holdLoading } = useHold(eventId)
  const selection = useSelection(eventId)
  const createHold = useCreateHold(eventId)
  const releaseHold = useReleaseHold(eventId)

  const sectionId = params.get('section')
  const section = event?.sections.find((s) => s.id === sectionId) ?? null

  const selectedBySection = useMemo(() => {
    const m = new Map<string, number>()
    for (const s of selection.seats) m.set(s.sectionId, (m.get(s.sectionId) ?? 0) + 1)
    return m
  }, [selection.seats])

  if (isError && !event && isApiError(error) && error.code === 'EVENT_NOT_FOUND') {
    return <StateMessage icon="ticket" title="Event not found" body="It may have ended or the link is wrong." actionLabel="Browse events" onAction={() => navigate('/')} />
  }
  if (isError && !event) return <QueryError error={error} title="Could not load this event" onRetry={() => refetch()} />
  if (isLoading || !event) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6" aria-busy="true">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-6 h-12 w-2/3" />
        <Skeleton className="mt-8 h-[460px] rounded-[28px]" />
      </div>
    )
  }

  const openSection = (id: string | null) => setParams(id ? { section: id } : {}, { replace: false })

  const toggleSeat = (seat: Seat, sec: Section) => {
    if (hold) {
      toast({ kind: 'info', title: 'You already have seats on hold', body: 'Check out or release them before picking others.' })
      return
    }
    const tier = event.tiers.find((t) => t.id === sec.tierId)!
    selection.toggle({ id: seat.id, label: seat.label, sectionId: sec.id, sectionName: sec.name, tierId: tier.id, tierName: tier.name, priceCents: tier.priceCents })
  }

  const holdSeats = () => {
    createHold.mutate(
      { seatIds: selection.seats.map((s) => s.id) },
      {
        onSuccess: () => {
          selection.clear()
          navigate(`/events/${eventId}/checkout`)
        },
        onError: (err) => {
          if (isApiError(err) && err.code === 'SEATS_UNAVAILABLE') {
            const gone = err.details?.unavailableSeatIds ?? []
            selection.remove(gone)
            toast({ kind: 'error', title: 'Someone got there first', body: `${gone.length || 'Some'} of your seats ${gone.length === 1 ? 'was' : 'were'} just taken. Nothing was reserved, pick other seats.`, durationMs: 7000 })
          } else if (isApiError(err) && err.code === 'HOLD_EXISTS') {
            navigate(`/events/${eventId}/checkout`)
          } else {
            toast({ kind: 'error', title: 'Could not hold your seats', body: 'Please try again.' })
          }
        },
      },
    )
  }

  const flat = event.layout === 'FLAT'
  if (!event.sections.length) {
    return <StateMessage icon="ticket" title="Seating is not available yet" body="This event has no seats on sale at the moment." actionLabel="Browse events" onAction={() => navigate('/')} />
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-32 pt-8 sm:px-6 lg:pb-16">
      <Header event={event} />
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          {flat ? (
            <div className="space-y-5">
              {event.sections.map((s) => (
                <FlatTierGrid key={s.id} event={event} section={s} selectedIds={selection.ids} onToggle={toggleSeat} />
              ))}
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={section?.id ? 'section' : 'overview'} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.2 }}>
                {section ? (
                  <SectionView event={event} section={section} selectedIds={selection.ids} onToggle={toggleSeat} onBack={() => openSection(null)} onOpenSection={openSection} />
                ) : (
                  <VenueOverview event={event} selectedBySection={selectedBySection} onOpenSection={openSection} />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
        <OrderSummary
          event={event}
          seats={selection.seats}
          totalCents={selection.totalCents}
          hold={hold}
          holdLoading={holdLoading}
          holding={createHold.isPending}
          releasing={releaseHold.isPending}
          onHold={holdSeats}
          onClear={selection.clear}
          onRelease={() => releaseHold.mutate()}
        />
      </div>
    </div>
  )
}
