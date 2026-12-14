import type { ReactNode } from 'react'
import { cn } from '@/lib/cn.ts'
import { Icon, type IconName } from './Icon.tsx'

interface Props {
  icon: IconName
  /** Element to render. Defaults to an inline `span`. */
  as?: 'span' | 'p' | 'div'
  /** `flex` (block-level row) or `inline-flex`. Defaults to inline. */
  block?: boolean
  className?: string
  iconClassName?: string
  children: ReactNode
}

/** An icon followed by text on one line, e.g. a pin and a venue name. */
export function IconLabel({ icon, as: Tag = 'span', block, className, iconClassName, children }: Props) {
  return (
    <Tag className={cn(block ? 'flex' : 'inline-flex', 'items-center gap-1.5', className)}>
      <Icon name={icon} className={iconClassName} />
      {children}
    </Tag>
  )
}
