import { Skeleton } from '@/components/feedback/Skeleton.tsx'

/** Placeholder tiles shown while events load. */
export function EventsGridSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-[440px] rounded-[28px]" />
      ))}
    </div>
  )
}
