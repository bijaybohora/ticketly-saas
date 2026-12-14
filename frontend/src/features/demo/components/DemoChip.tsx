import type { ReactNode } from 'react'
import { cn } from '@/lib/cn.ts'

/** Pill button for a single demo action. `active` marks a toggled-on state. */
export function DemoChip({ onClick, active, children }: { onClick: () => void; active?: boolean; children: ReactNode }) {
  return (
    <button onClick={onClick} className={cn('rounded-full px-3 py-1.5 text-xs font-medium transition-colors', active ? 'bg-accent text-white' : 'bg-surface text-ink hover:bg-black/[0.07]')}>
      {children}
    </button>
  )
}
