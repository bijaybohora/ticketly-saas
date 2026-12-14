import { motion } from 'motion/react'
import { IconCircle } from '@/components/ui/IconCircle.tsx'

const MotionIconCircle = motion.create(IconCircle)

/** Green circle that pops in while a check mark draws itself. */
export function ConfirmationCheck() {
  return (
    <MotionIconCircle initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 340, damping: 14 }} className="h-20 w-20 bg-ok-soft text-ok-ink">
      <motion.svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <motion.polyline points="20 6 9 17 4 12" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2, duration: 0.45 }} />
      </motion.svg>
    </MotionIconCircle>
  )
}
