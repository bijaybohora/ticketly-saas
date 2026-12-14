import { Skeleton } from '@/components/feedback/Skeleton.tsx'
import { PageContainer } from '@/components/ui/PageContainer.tsx'

export function CheckoutSkeleton() {
  return (
    <PageContainer width="4xl" busy className="px-4 py-10 sm:px-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="mt-8 h-72 rounded-[28px]" />
    </PageContainer>
  )
}
