import { motion } from 'motion/react'
import { Button, LinkButton } from '@/components/ui/Button.tsx'
import { formatUsd } from '@/lib/format'

interface Props {
  seatCount: number
  totalCents: number
  /** Set while seats are held: shows "Checkout" instead of "Hold seats". */
  checkoutHref: string | undefined
  holding: boolean
  onHold: () => void
  onOpenDetails: () => void
}

/** Bottom bar on small screens: count, total, and the main action. Tap the left side for details. */
export function MobileSummaryBar({ seatCount, totalCents, checkoutHref, holding, onHold, onOpenDetails }: Props) {
  return (
    <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-white/80 p-3 backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-xl items-center gap-3">
        <button onClick={onOpenDetails} className="flex-1 text-left">
          <p className="text-xs text-ink-3">
            {seatCount} {seatCount === 1 ? 'seat' : 'seats'}
            {checkoutHref ? ' on hold' : ''} · details
          </p>
          <p className="text-xl font-semibold tracking-tight">{formatUsd(totalCents)}</p>
        </button>
        {checkoutHref ? (
          <LinkButton to={checkoutHref} size="lg">
            Checkout
          </LinkButton>
        ) : (
          <Button size="lg" onClick={onHold} disabled={holding}>
            {holding ? 'Reserving…' : 'Hold seats'}
          </Button>
        )}
      </div>
    </motion.div>
  )
}
