import { motion, MotionConfig } from 'motion/react'
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { API_MODE } from '../../api/client.ts'
import { useBookings } from '../../api/hooks.ts'
import { cn } from '../../lib/cn.ts'
import { DemoTools } from '../../features/demo/DemoTools.tsx'
import { Icon } from '../ui/Icon.tsx'
import { ToastProvider } from '../ui/Toast.tsx'
import { UserSwitcher } from './UserSwitcher.tsx'

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-full px-3 py-1.5 text-sm font-medium transition-colors', isActive ? 'bg-black/[0.06] text-ink' : 'text-ink-2 hover:text-ink')

function Header() {
  const { data: bookings } = useBookings()
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-white/75 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-6">
          <NavLink to="/" className="flex items-center gap-2" aria-label="Ticketly home">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-white">
              <Icon name="ticket" className="h-4 w-4" />
            </span>
            <span className="hidden text-[17px] font-semibold tracking-tight sm:inline">Ticketly</span>
          </NavLink>
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={navClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navClass}>
              Bookings
              {!!bookings?.length && <span className="ml-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white">{bookings.length}</span>}
            </NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden rounded-full bg-black/[0.05] px-2.5 py-1 text-xs font-medium text-ink-2 md:inline" title="All prices are in US dollars">
            USD
          </span>
          <UserSwitcher />
        </div>
      </div>
    </header>
  )
}

/** App chrome: frosted header, animated page transitions, toasts, and (mock mode) the demo tools. */
export function AppLayout() {
  const { pathname } = useLocation()
  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
      <ToastProvider>
        <Header />
        <motion.main key={pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.28, 0.11, 0.32, 1] }} className="min-h-[calc(100vh-3.5rem)]">
          <Outlet />
        </motion.main>
        <footer className="border-t border-hairline py-8 text-center text-xs text-ink-3">Ticketly demo. Payments are simulated. All prices in USD.</footer>
        {API_MODE === 'mock' && <DemoTools />}
        <ScrollRestoration />
      </ToastProvider>
    </MotionConfig>
  )
}
