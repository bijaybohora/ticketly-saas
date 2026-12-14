import { Button, LinkButton } from '@/components/ui/Button.tsx'
import { HoldStatusCard } from './HoldStatusCard.tsx'

interface Props {
  remainingMs: number
  seatCount: number
  totalCents: number
  checkoutHref: string
  releasing: boolean
  onRelease: () => void
}

/** What the sidebar shows once seats are held: the timer and the way to pay or give them up. */
export function ActiveHoldPanel({ remainingMs, seatCount, totalCents, checkoutHref, releasing, onRelease }: Props) {
  return (
    <div>
      <HoldStatusCard remainingMs={remainingMs} seatCount={seatCount} totalCents={totalCents} />
      <LinkButton to={checkoutHref} size="lg" className="mt-4 w-full">
        Continue to checkout
      </LinkButton>
      <Button variant="ghost" className="mt-1 w-full text-ink-2" onClick={onRelease} disabled={releasing}>
        Release seats
      </Button>
    </div>
  )
}
