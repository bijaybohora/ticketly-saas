import { motion } from 'motion/react'
import { DEMAND_OPTIONS, type DemandKey } from '../demandOptions.ts'
import { DemoChip } from './DemoChip.tsx'
import { DemoRow } from './DemoRow.tsx'

export interface DemoActions {
  onAddMinute: () => void
  onExpireHold: () => void
  onGrabSeat: () => void
  onToggleFailNext: () => void
  onSetDemand: (key: DemandKey) => void
  onReset: () => void
}

interface Props extends DemoActions {
  failNext: boolean
  /** Set when the user is on an event page; unlocks the demand controls. */
  eventId: string | undefined
}

/** The open panel of demo controls. */
export function DemoPanel({ failNext, eventId, onAddMinute, onExpireHold, onGrabSeat, onToggleFailNext, onSetDemand, onReset }: Props) {
  return (
    <motion.div initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.96 }} className="mb-3 w-80 rounded-3xl bg-white/90 p-5 shadow-lift ring-1 ring-hairline backdrop-blur-xl">
      <p className="mb-3 text-[15px] font-semibold tracking-tight">Demo tools</p>
      <DemoRow title="Hold timer" hint="Skip time so the 3 minute hold runs out.">
        <DemoChip onClick={onAddMinute}>+1 min</DemoChip>
        <DemoChip onClick={onExpireHold}>Expire hold</DemoChip>
      </DemoRow>
      <DemoRow title="Rival takes your seat" hint="Someone else grabs the first seat you selected.">
        <DemoChip onClick={onGrabSeat}>Grab my seat</DemoChip>
      </DemoRow>
      <DemoRow title="Next payment" hint="Otherwise about 1 in 10 fail at random.">
        <DemoChip active={failNext} onClick={onToggleFailNext}>
          {failNext ? 'Will fail' : 'Will succeed'}
        </DemoChip>
      </DemoRow>
      {eventId && (
        <DemoRow title="Demand for this event">
          {DEMAND_OPTIONS.map(([key, label]) => (
            <DemoChip key={key} onClick={() => onSetDemand(key)}>
              {label}
            </DemoChip>
          ))}
        </DemoRow>
      )}
      <DemoRow title="Reset">
        <DemoChip onClick={onReset}>Reset all data</DemoChip>
      </DemoRow>
    </motion.div>
  )
}
