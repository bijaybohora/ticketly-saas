import { motion } from 'motion/react'
import { cn } from '@/lib/cn.ts'

/** Small spinning ring. Inherits white-on-colour styling for use inside primary buttons. */
export function Spinner({ className }: { className?: string }) {
  return (
    <motion.span
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
      className={cn('h-4 w-4 rounded-full border-2 border-white/40 border-t-white', className)}
      aria-hidden="true"
    />
  )
}
