import type { ReactNode } from 'react'
import { cn } from '@/lib/cn.ts'

const WIDTH = {
  md: 'max-w-md',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
  '6xl': 'max-w-6xl',
} as const

interface Props {
  /** Max content width. */
  width: keyof typeof WIDTH
  /** Padding and any other layout classes, e.g. `px-4 py-10 sm:px-6`. */
  className?: string
  busy?: boolean
  children: ReactNode
}

/** Centered page column. Every route renders its content inside one. */
export function PageContainer({ width, className, busy, children }: Props) {
  return (
    <div className={cn('mx-auto', WIDTH[width], className)} aria-busy={busy || undefined}>
      {children}
    </div>
  )
}
