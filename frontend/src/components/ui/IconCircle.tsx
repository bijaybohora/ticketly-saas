import type { ComponentPropsWithRef } from 'react'
import { cn } from '@/lib/cn.ts'
import { Icon, type IconName } from './Icon.tsx'

type Props = ComponentPropsWithRef<'span'> & {
  /** Shorthand: renders this icon. Use `children` for custom content (e.g. an animated glyph). */
  icon?: IconName
  iconClassName?: string
  strokeWidth?: number
}

/**
 * A round chip that centres an icon. Size and tone come from `className`, e.g. `h-14 w-14 bg-surface`.
 * Extra props are forwarded, so it can be wrapped with `motion.create(IconCircle)`.
 */
export function IconCircle({ icon, iconClassName, strokeWidth, className, children, ...props }: Props) {
  return (
    <span className={cn('flex items-center justify-center rounded-full', className)} {...props}>
      {icon ? <Icon name={icon} className={iconClassName} strokeWidth={strokeWidth} /> : children}
    </span>
  )
}
