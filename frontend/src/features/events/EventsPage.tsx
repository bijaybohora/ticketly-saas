import { motion } from 'motion/react'
import { useEvents } from '../../api/hooks.ts'
import { Skeleton } from '../../components/ui/Skeleton.tsx'
import { QueryError } from '../../components/ui/QueryError.tsx'
import { StateMessage } from '../../components/ui/StateMessage.tsx'
import { EventCard } from './EventCard.tsx'

/** `/` : upcoming events. */
export function EventsPage() {
  const { data, isLoading, isError, error, refetch } = useEvents()
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-6 pt-14 text-center sm:px-6 sm:pt-20">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold uppercase tracking-[0.14em] text-accent">
          Live events
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.6, ease: [0.28, 0.11, 0.32, 1] }} className="mx-auto mt-3 max-w-3xl text-balance text-[44px] font-semibold leading-[1.05] tracking-tight sm:text-[64px]">
          Your seat. Held for you.
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.6, ease: [0.28, 0.11, 0.32, 1] }} className="mx-auto mt-5 max-w-xl text-balance text-xl text-ink-2">
          Pick the exact seat, we reserve it for three minutes while you pay. No one else can take it.
        </motion.p>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
        {isError && !data ? (
          <QueryError error={error} title="We could not load events" onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-[440px] rounded-[28px]" />
            ))}
          </div>
        ) : !data?.length ? (
          <StateMessage icon="calendar" title="No events yet" body="There is nothing on sale right now. Check back soon." actionLabel="Refresh" onAction={() => refetch()} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((e, i) => (
              <EventCard key={e.id} event={e} index={i} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
