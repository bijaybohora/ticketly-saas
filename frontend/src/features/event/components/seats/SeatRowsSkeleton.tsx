import { Skeleton } from '@/components/feedback/Skeleton.tsx'

/** Placeholder rows shown while a section's seats load. */
export function SeatRowsSkeleton({ rows, seatsPerRow }: { rows: number; seatsPerRow: number }) {
  return (
    <div className="mx-auto w-fit space-y-2" aria-busy="true">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-2">
          {Array.from({ length: seatsPerRow }, (_, i) => (
            <Skeleton key={i} onSurface className="h-8 w-8 rounded-[10px]" />
          ))}
        </div>
      ))}
    </div>
  )
}
