import { Link } from 'react-router-dom'

export function AppFooter() {
  return (
    <footer className="border-t border-hairline py-8 text-center text-xs text-ink-3">
      <p>Ticketly demo. Payments are simulated. All prices in USD.</p>
      <Link to="/admin/events/new" className="mt-2 inline-block hover:text-ink-2 hover:underline">
        Admin: create event
      </Link>
    </footer>
  )
}
