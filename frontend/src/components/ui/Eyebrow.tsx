import type { ReactNode } from 'react'
import { cn } from '@/lib/cn.ts'

/** Small uppercase accent label that sits above a title. */
export function Eyebrow({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn('text-sm font-semibold uppercase tracking-[0.12em] text-accent', className)}>{children}</p>
}
