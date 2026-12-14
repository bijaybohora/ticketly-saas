import { AnimatePresence } from 'motion/react'
import { Icon } from '@/components/ui/Icon.tsx'
import { DemoPanel, type DemoActions } from './DemoPanel.tsx'

interface Props extends DemoActions {
  open: boolean
  onToggleOpen: () => void
  failNext: boolean
  eventId: string | undefined
}

/** Floating "Demo" launcher that opens the control panel. Hidden on small screens. */
export function DemoTools({ open, onToggleOpen, ...panelProps }: Props) {
  return (
    <div className="fixed bottom-4 left-4 z-40 hidden sm:block">
      <AnimatePresence>{open && <DemoPanel {...panelProps} />}</AnimatePresence>
      <button onClick={onToggleOpen} aria-expanded={open} className="flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-white shadow-lift transition-transform active:scale-95">
        <Icon name="sliders" /> Demo
      </button>
    </div>
  )
}
