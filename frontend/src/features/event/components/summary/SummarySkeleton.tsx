import { Skeleton } from '@/components/feedback/Skeleton.tsx'

/** Placeholder for the sidebar while the user's hold is loading. */
export function SummarySkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      <Skeleton className="h-20" />
      <Skeleton className="h-12 rounded-full" />
    </div>
  )
}
