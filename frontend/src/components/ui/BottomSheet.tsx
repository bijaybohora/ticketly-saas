import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn.ts'

interface Props {
  open: boolean
  onClose: () => void
  /** Extra classes for the full-screen wrapper, e.g. `lg:hidden` to show it on small screens only. */
  className?: string
  children: ReactNode
}

/** Modal sheet that slides up from the bottom. Tap the backdrop or drag down to close. */
export function BottomSheet({ open, onClose, className, children }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <div className={cn('fixed inset-0 z-50', className)}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => info.offset.y > 120 && onClose()}
            className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[28px] bg-white p-6 pb-10 shadow-lift"
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-black/15" />
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
