import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/cn.ts'

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-full px-3 py-1.5 text-sm font-medium transition-colors', isActive ? 'bg-black/[0.06] text-ink' : 'text-ink-2 hover:text-ink')

/** Primary navigation. Shows how many bookings the current user has. */
export function MainNav({ bookingsCount }: { bookingsCount: number }) {
  return (
    <nav className="flex items-center gap-1">
      <NavLink to="/" end className={navClass}>
        Events
      </NavLink>
      <NavLink to="/bookings" className={navClass}>
        Bookings
        {bookingsCount > 0 && <span className="ml-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white">{bookingsCount}</span>}
      </NavLink>
    </nav>
  )
}
