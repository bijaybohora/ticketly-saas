import { motion } from 'motion/react'
import { Icon, type IconName } from '@/components/ui/Icon.tsx'
import { cn } from '@/lib/cn.ts'
import type { ToastItem, ToastKind } from './types.ts'

const TONE: Record<ToastKind, { icon: IconName; chip: string }> = {
  info: { icon: 'clock', chip: 'bg-accent-soft text-accent' },
  success: { icon: 'check', chip: 'bg-ok-soft text-ok-ink' },
  error: { icon: 'alert', chip: 'bg-bad-soft text-bad-ink' },
}

/** One frosted-glass notification. */
export function ToastCard({ toast }: { toast: ToastItem }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-white/80 p-4 shadow-lift ring-1 ring-black/5 backdrop-blur-xl"
    >
      <span className={cn('mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full', TONE[toast.kind].chip)}>
        <Icon name={TONE[toast.kind].icon} />
      </span>
      <div className="min-w-0">
        <p className="text-[15px] font-semibold">{toast.title}</p>
        {toast.body && <p className="mt-0.5 text-sm text-ink-2">{toast.body}</p>}
      </div>
    </motion.div>
  )
}
