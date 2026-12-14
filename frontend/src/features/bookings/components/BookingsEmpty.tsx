import { StateMessage } from '@/components/feedback/StateMessage.tsx'
import { LinkButton } from '@/components/ui/Button.tsx'

/** Shown when the user has no bookings yet. */
export function BookingsEmpty() {
  return (
    <div className="rounded-[28px] bg-surface py-12">
      <StateMessage icon="ticket" title="No bookings yet" body="Pick an event and grab your seats." />
      <div className="-mt-12 flex justify-center pb-4">
        <LinkButton to="/">Browse events</LinkButton>
      </div>
    </div>
  )
}
