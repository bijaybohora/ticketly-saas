import { Skeleton } from '@/components/feedback/Skeleton.tsx'

export function BookingsListSkeleton() {
  return (
    <div className="space-y-4">
      {[0, 1].map((i) => (
        <Skeleton key={i} className="h-32 rounded-[28px]" />
      ))}
    </div>
  )
}
