import { cn } from '../../lib/cn.ts'

/**
 * Shimmering placeholder block used while data loads. Use `onSurface` when it sits on a grey
 * (`bg-surface`) card, where the default tone would be invisible.
 */
export function Skeleton({ className, onSurface }: { className?: string; onSurface?: boolean }) {
  return <div className={cn('animate-pulse rounded-2xl', onSurface ? 'bg-black/[0.07]' : 'bg-surface', className)} aria-hidden="true" />
}
