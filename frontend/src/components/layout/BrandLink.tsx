import { NavLink } from 'react-router-dom'
import { Icon } from '@/components/ui/Icon.tsx'

/** Logo and product name; links home. */
export function BrandLink() {
  return (
    <NavLink to="/" className="flex items-center gap-2" aria-label="Ticketly home">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-white">
        <Icon name="ticket" className="h-4 w-4" />
      </span>
      <span className="hidden text-[17px] font-semibold tracking-tight sm:inline">Ticketly</span>
    </NavLink>
  )
}
