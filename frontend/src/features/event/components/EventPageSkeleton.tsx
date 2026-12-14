import { Skeleton } from '@/components/feedback/Skeleton.tsx'
import { PageContainer } from '@/components/ui/PageContainer.tsx'

export function EventPageSkeleton() {
  return (
    <PageContainer width="6xl" busy className="px-4 py-10 sm:px-6">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-6 h-12 w-2/3" />
      <Skeleton className="mt-8 h-[460px] rounded-[28px]" />
    </PageContainer>
  )
}
