import { cn } from '@/lib/cn.ts'

/** Small white note shown when a section or tier has no seats. */
export function NoSeatsNote({ className, children }: { className?: string; children: string }) {
  return <p className={cn('rounded-2xl bg-white px-4 py-6 text-center text-sm text-ink-2', className)}>{children}</p>
}
