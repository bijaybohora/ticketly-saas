import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { HOLD_DURATION_MS } from '@/api/mock/fixtures.ts'
import { mockControls } from '@/api/mock/mockServer.ts'
import { useToast } from '@/components/feedback'
import { getSelectedSeats } from '@/state/selection.ts'
import { DemoTools } from '../components/DemoTools.tsx'
import type { DemandKey } from '../demandOptions.ts'

/**
 * Mock-only panel to trigger the hard cases on demand: hold expiry, a rival taking your seat,
 * failed payments and sold-out events. It talks to `mockControls`; the real backend has none of this.
 */
export function DemoToolsContainer() {
  const [open, setOpen] = useState(false)
  const [failNext, setFailNext] = useState(false)
  const qc = useQueryClient()
  const toast = useToast()
  const { pathname } = useLocation()
  const eventId = /^\/events\/([^/]+)/.exec(pathname)?.[1]

  const refresh = () => void qc.invalidateQueries()

  const grabSeat = () => {
    const seat = getSelectedSeats()[0]
    if (!seat) return toast({ title: 'Select a seat first' })
    mockControls.rivalGrab(seat.id)
    refresh()
  }

  return (
    <DemoTools
      open={open}
      onToggleOpen={() => setOpen((o) => !o)}
      failNext={failNext}
      eventId={eventId}
      onAddMinute={() => {
        mockControls.fastForward(60_000)
        refresh()
      }}
      onExpireHold={() => {
        mockControls.fastForward(HOLD_DURATION_MS)
        refresh()
      }}
      onGrabSeat={grabSeat}
      onToggleFailNext={() => {
        mockControls.failNextPayment(!failNext)
        setFailNext(!failNext)
      }}
      onSetDemand={(key: DemandKey) => {
        if (!eventId) return
        mockControls.setDemand(eventId, key)
        refresh()
      }}
      onReset={() => {
        mockControls.reset()
        setFailNext(false)
        refresh()
        toast({ kind: 'success', title: 'Demo data reset' })
      }}
    />
  )
}
