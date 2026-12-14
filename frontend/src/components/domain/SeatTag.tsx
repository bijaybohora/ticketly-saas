import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/cn.ts'

type Tone = 'soft' | 'outline'

const TONES: Record<Tone, string> = {
  /** Tinted fill, for use on white. */
  soft: 'bg-accent-soft',
  /** White with an accent ring, for use on grey cards. */
  outline: 'bg-white ring-1 ring-accent/25',
}

type Props = ComponentPropsWithoutRef<'span'> & { tone?: Tone }

/** Small label for one seat, e.g. "A-12". */
export function SeatTag({ tone = 'soft', className, ...props }: Props) {
  return <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium text-accent', TONES[tone], className)} {...props} />
}
