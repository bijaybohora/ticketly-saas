import type { ReactNode } from 'react'
import { cn } from '@/lib/cn.ts'

interface Props {
  /** Id of the control inside, so the label and the messages are linked to it. */
  id: string
  label: string
  /** Shows a quiet "Optional" tag next to the label. */
  optional?: boolean
  hint?: string
  error?: string
  className?: string
  children: ReactNode
}

/** Label, control, hint and error message of one form field. */
export function FormField({ id, label, optional, hint, error, className, children }: Props) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="flex items-baseline gap-2 text-[13px] font-medium text-ink">
        {label}
        {optional && <span className="text-xs font-normal text-ink-3">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-bad-ink">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-ink-3">
            {hint}
          </p>
        )
      )}
    </div>
  )
}