import { cn } from '@/lib/cn.ts'

/** Shared look of text inputs and selects. */
export const inputClass = (invalid?: boolean) =>
  cn(
    'h-11 w-full rounded-xl border bg-white px-3.5 text-[15px] text-ink outline-none transition-shadow placeholder:text-ink-3',
    'focus:border-accent focus:ring-4 focus:ring-accent/15 disabled:bg-surface disabled:text-ink-3',
    invalid ? 'border-bad focus:border-bad focus:ring-bad/15' : 'border-line',
  )

/** aria-describedby for a control wrapped in a `FormField`. */
export const describedBy = (id: string, error?: string, hint?: string) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined)
