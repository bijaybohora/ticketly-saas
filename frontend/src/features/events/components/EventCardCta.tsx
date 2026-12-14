import { Icon } from '@/components/ui/Icon.tsx'
import { cn } from '@/lib/cn.ts'

/** Call-to-action pill at the foot of an event tile. Reacts to the tile's `group` hover. */
export function EventCardCta({ soldOut }: { soldOut: boolean }) {
  return (
    <span className={cn('inline-flex h-10 items-center gap-1 rounded-full px-5 text-[15px] font-medium transition-colors', soldOut ? 'bg-black/[0.06] text-ink-3' : 'bg-accent text-white group-hover:bg-accent-hover')}>
      {soldOut ? 'Sold out' : 'Select seats'}
      {!soldOut && <Icon name="chevronRight" className="h-4 w-4" />}
    </span>
  )
}
