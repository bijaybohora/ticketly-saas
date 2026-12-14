import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn.ts'
import { Icon } from './Icon.tsx'

const STYLE = 'inline-flex items-center gap-1 text-[15px] text-link hover:underline'

type Props = { className?: string; children: ReactNode } & ({ to: string; onClick?: never } | { onClick: () => void; to?: never })

/** "< Label" link back to the previous step. Pass `to` to navigate, or `onClick` for in-page state. */
export function BackLink({ to, onClick, className, children }: Props) {
  const content = (
    <>
      <Icon name="chevronLeft" className="h-4 w-4" /> {children}
    </>
  )
  return to !== undefined ? (
    <Link to={to} className={cn(STYLE, className)}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cn(STYLE, className)}>
      {content}
    </button>
  )
}
