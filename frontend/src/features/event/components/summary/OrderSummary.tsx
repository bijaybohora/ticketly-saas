import { AnimatePresence } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { BottomSheet } from '@/components/ui/BottomSheet.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { MobileSummaryBar } from './MobileSummaryBar.tsx'

interface Props {
  seatCount: number
  totalCents: number
  /** Set while seats are held: where "Checkout" goes. */
  checkoutHref: string | undefined
  holding: boolean
  onHold: () => void
  /** The summary content, shown in the sidebar (desktop) and the sheet (mobile). */
  children: ReactNode
}

function SummaryHeading() {
  return <h2 className="mb-4 text-[19px] font-semibold tracking-tight">Your selection</h2>
}

/** Desktop: sticky card on the right. Mobile: bottom bar that opens a sheet. */
export function OrderSummary({ seatCount, totalCents, checkoutHref, holding, onHold, children }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false)

  return (
    <>
      <aside className="hidden lg:block">
        <Card tone="elevated" className="sticky top-20 p-6">
          <SummaryHeading />
          {children}
        </Card>
      </aside>

      <AnimatePresence>
        {seatCount > 0 && <MobileSummaryBar seatCount={seatCount} totalCents={totalCents} checkoutHref={checkoutHref} holding={holding} onHold={onHold} onOpenDetails={() => setSheetOpen(true)} />}
      </AnimatePresence>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} className="lg:hidden">
        <SummaryHeading />
        {children}
      </BottomSheet>
    </>
  )
}
