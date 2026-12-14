import { useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { mockControls } from '../../api/mock/mockServer.ts'
import { Icon } from '../../components/ui/Icon.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { HOLD_DURATION_MS } from '../../api/mock/fixtures.ts'
import { cn } from '../../lib/cn.ts'
import { getSelectedSeats } from '../../state/selection.ts'

const DEMAND = [
  ['plenty', 'Plenty left'],
  ['filling', 'Filling fast'],
  ['almost', 'Almost gone'],
  ['sold', 'Sold out'],
  ['default', 'Default'],
] as const

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-hairline py-3 first:border-t-0 first:pt-0">
      <p className="text-[13px] font-semibold">{title}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-3">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

function Chip({ onClick, active, children }: { onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn('rounded-full px-3 py-1.5 text-xs font-medium transition-colors', active ? 'bg-accent text-white' : 'bg-surface text-ink hover:bg-black/[0.07]')}>
      {children}
    </button>
  )
}

/**
 * Mock-only panel to trigger the hard cases on demand: hold expiry, a rival taking your seat,
 * failed payments and sold-out events. It talks to `mockControls`; the real backend has none of this.
 */
export function DemoTools() {
  const [open, setOpen] = useState(false)
  const [failNext, setFailNext] = useState(false)
  const qc = useQueryClient()
  const toast = useToast()
  const { pathname } = useLocation()
  const eventId = /^\/events\/([^/]+)/.exec(pathname)?.[1]

  const refresh = () => void qc.invalidateQueries()

  return (
    <div className="fixed bottom-4 left-4 z-40 hidden sm:block">
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.96 }} className="mb-3 w-80 rounded-3xl bg-white/90 p-5 shadow-lift ring-1 ring-hairline backdrop-blur-xl">
            <p className="mb-3 text-[15px] font-semibold tracking-tight">Demo tools</p>
            <Row title="Hold timer" hint="Skip time so the 3 minute hold runs out.">
              <Chip onClick={() => { mockControls.fastForward(60_000); refresh() }}>+1 min</Chip>
              <Chip onClick={() => { mockControls.fastForward(HOLD_DURATION_MS); refresh() }}>Expire hold</Chip>
            </Row>
            <Row title="Rival takes your seat" hint="Someone else grabs the first seat you selected.">
              <Chip
                onClick={() => {
                  const seat = getSelectedSeats()[0]
                  if (!seat) return toast({ title: 'Select a seat first' })
                  mockControls.rivalGrab(seat.id)
                  refresh()
                }}
              >
                Grab my seat
              </Chip>
            </Row>
            <Row title="Next payment" hint="Otherwise about 1 in 10 fail at random.">
              <Chip active={failNext} onClick={() => { mockControls.failNextPayment(!failNext); setFailNext(!failNext) }}>
                {failNext ? 'Will fail' : 'Will succeed'}
              </Chip>
            </Row>
            {eventId && (
              <Row title="Demand for this event">
                {DEMAND.map(([k, label]) => (
                  <Chip key={k} onClick={() => { mockControls.setDemand(eventId, k); refresh() }}>{label}</Chip>
                ))}
              </Row>
            )}
            <Row title="Reset">
              <Chip onClick={() => { mockControls.reset(); setFailNext(false); refresh(); toast({ kind: 'success', title: 'Demo data reset' }) }}>Reset all data</Chip>
            </Row>
          </motion.div>
        )}
      </AnimatePresence>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-white shadow-lift transition-transform active:scale-95">
        <Icon name="sliders" /> Demo
      </button>
    </div>
  )
}
