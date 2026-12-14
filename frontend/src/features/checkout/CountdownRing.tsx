import { motion } from 'motion/react'
import { formatClock } from '../../lib/dates.ts'
import { cn } from '../../lib/cn.ts'

/** Circular countdown. Turns orange then red as the hold runs low. */
export function CountdownRing({ remainingMs, totalMs }: { remainingMs: number; totalMs: number }) {
  const R = 54
  const C = 2 * Math.PI * R
  const ratio = Math.min(1, Math.max(0, remainingMs / totalMs))
  const low = remainingMs < 60_000
  const critical = remainingMs < 30_000
  const stroke = critical ? '#ff3b30' : low ? '#ff9500' : '#0071e3'
  return (
    <div className="relative h-36 w-36" role="timer" aria-label={`Seats held for ${formatClock(remainingMs)}`}>
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="8" />
        <motion.circle cx="64" cy="64" r={R} fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} animate={{ strokeDashoffset: C * (1 - ratio), stroke }} transition={{ duration: 0.3, ease: 'linear' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn('text-[34px] font-semibold tabular-nums leading-none tracking-tight', critical ? 'text-bad' : low ? 'text-hot-ink' : 'text-ink')}>{formatClock(remainingMs)}</span>
        <span className="mt-1 text-[11px] font-medium uppercase tracking-wider text-ink-3">remaining</span>
      </div>
    </div>
  )
}
