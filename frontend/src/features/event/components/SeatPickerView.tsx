import type { ReactNode } from 'react'
import type { EventDetail } from '@/api/types.ts'
import { PageContainer } from '@/components/ui/PageContainer.tsx'
import { EventHeader } from './EventHeader.tsx'

interface Props {
  event: EventDetail
  /** The seat map or seat grid. */
  seating: ReactNode
  /** The order summary sidebar. */
  summary: ReactNode
}

/** Page layout for picking seats: event header, then seating on the left and the summary on the right. */
export function SeatPickerView({ event, seating, summary }: Props) {
  return (
    <PageContainer width="6xl" className="px-4 pb-32 pt-8 sm:px-6 lg:pb-16">
      <EventHeader event={event} />
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">{seating}</div>
        {summary}
      </div>
    </PageContainer>
  )
}
