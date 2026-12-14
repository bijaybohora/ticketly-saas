import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { Spinner } from '@/components/ui/Spinner.tsx'
import { HOLD_MINUTES } from '@/domain/hold.ts'
import { formatUsd } from '@/lib/format'
import { CountdownRing } from './CountdownRing.tsx'
import { SimulateFailureToggle } from './SimulateFailureToggle.tsx'

interface Props {
  remainingMs: number
  totalCents: number
  paying: boolean
  releasing: boolean
  simulateFailure: boolean
  onSimulateFailureChange: (value: boolean) => void
  onPay: () => void
  onRelease: () => void
}

/** Sidebar with the hold timer and the pay / release buttons. */
export function PaymentPanel({ remainingMs, totalCents, paying, releasing, simulateFailure, onSimulateFailureChange, onPay, onRelease }: Props) {
  return (
    <Card as="aside" tone="elevated" className="flex flex-col items-center p-6">
      <CountdownRing remainingMs={remainingMs} totalMs={HOLD_MINUTES * 60_000} />
      <p className="mt-3 text-center text-sm text-ink-2">Your seats are reserved just for you.</p>
      <Button size="lg" className="mt-5 w-full" onClick={onPay} disabled={paying}>
        {paying ? (
          <>
            <Spinner />
            Processing…
          </>
        ) : (
          `Pay ${formatUsd(totalCents)}`
        )}
      </Button>
      <Button variant="ghost" className="mt-1 w-full text-ink-2" disabled={paying || releasing} onClick={onRelease}>
        Release seats
      </Button>
      <SimulateFailureToggle checked={simulateFailure} onChange={onSimulateFailureChange} />
      <p className="mt-3 text-center text-[11px] text-ink-3">Payment is simulated. No card needed.</p>
    </Card>
  )
}
