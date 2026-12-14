import { cn } from '@/lib/cn.ts'
import { formatUsd } from '@/lib/format'

interface Props {
  cents: number
  /** Small label next to the price, e.g. "per seat" or "From". */
  caption: string
  /** Show the caption above or below the price. */
  captionPlacement?: 'above' | 'below'
  className?: string
}

/** Large price with a small caption. Alignment (e.g. `text-right`) comes from `className`. */
export function PriceTag({ cents, caption, captionPlacement = 'below', className }: Props) {
  const price = <p className="text-[28px] font-semibold leading-none tracking-tight">{formatUsd(cents)}</p>
  return (
    <div className={cn(className)}>
      {captionPlacement === 'above' && <p className="text-xs text-ink-3">{caption}</p>}
      {price}
      {captionPlacement === 'below' && <p className="mt-1 text-xs text-ink-3">{caption}</p>}
    </div>
  )
}
