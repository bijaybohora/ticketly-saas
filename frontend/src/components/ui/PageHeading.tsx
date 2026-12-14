import type { ReactNode } from 'react'
import { cn } from '@/lib/cn.ts'

const TITLE_SIZE = {
  lg: 'text-[34px] sm:text-[44px]',
  md: 'text-[34px]',
  sm: 'text-[32px]',
} as const

interface TitleProps {
  size?: keyof typeof TITLE_SIZE
  className?: string
  children: ReactNode
}

/** The page's `<h1>`. */
export function PageTitle({ size = 'lg', className, children }: TitleProps) {
  return <h1 className={cn(TITLE_SIZE[size], 'font-semibold tracking-tight', className)}>{children}</h1>
}

/** One-line explanation under a page title. */
export function PageSubtitle({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn('text-[17px] text-ink-2', className)}>{children}</p>
}
