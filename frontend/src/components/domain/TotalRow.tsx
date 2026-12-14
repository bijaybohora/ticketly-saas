import { cn } from '@/lib/cn.ts'
import { formatUsd } from '@/lib/format'
import { AnimatedPrice } from './AnimatedPrice.tsx'

const AMOUNT_SIZE = { md: 'text-[30px]', lg: 'text-[34px]' } as const

interface Props {
  label: string
  cents: number
  size?: keyof typeof AMOUNT_SIZE
  /** Count smoothly to changes (for live selections). */
  animated?: boolean
  /** Spacing and the colour of the top rule, e.g. `mt-6 border-line`. */
  className?: string
}

/** Ruled "Total ... $X" line closing a list of line items. */
export function TotalRow({ label, cents, size = 'lg', animated, className }: Props) {
  const amountClass = cn(AMOUNT_SIZE[size], 'font-semibold leading-none tracking-tight')
  return (
    <div className={cn('flex items-end justify-between border-t pt-5', className)}>
      <span className="text-[15px] text-ink-2">{label}</span>
      {animated ? <AnimatedPrice cents={cents} className={amountClass} /> : <span className={amountClass}>{formatUsd(cents)}</span>}
    </div>
  )
}
