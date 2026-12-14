import type { Hold } from '@/api/types.ts'
import { useOnHoldExpired } from '@/api/hooks.ts'
import { useToast } from '@/components/feedback'
import { useCountdown } from '@/hooks/useCountdown.ts'
import { ActiveHoldPanel } from '../components/summary/ActiveHoldPanel.tsx'

interface Props {
  eventId: string
  hold: Hold
  releasing: boolean
  onRelease: () => void
}

/** Runs the hold countdown and announces expiry, then renders the held-seats panel. */
export function ActiveHoldContainer({ eventId, hold, releasing, onRelease }: Props) {
  const toast = useToast()
  const clearHold = useOnHoldExpired(eventId)
  const onExpire = () => {
    clearHold()
    toast({ kind: 'error', title: 'Your hold expired', body: 'The seats are available to others again.' })
  }
  const { remainingMs } = useCountdown(hold.expiresAt, onExpire)
  return <ActiveHoldPanel remainingMs={remainingMs} seatCount={hold.items.length} totalCents={hold.totalCents} checkoutHref={`/events/${eventId}/checkout`} releasing={releasing} onRelease={onRelease} />
}
