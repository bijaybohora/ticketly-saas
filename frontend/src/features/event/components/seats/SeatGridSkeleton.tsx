import { Skeleton } from '@/components/feedback/Skeleton.tsx'

/** `count` square placeholders for a seat grid. */
export function SeatGridSkeleton({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => <Skeleton key={i} onSurface className="aspect-square rounded-[10px]" />)
}
