import { useBookings } from '@/api/hooks.ts'
import { AppHeader } from './AppHeader.tsx'
import { UserSwitcherContainer } from './UserSwitcherContainer.tsx'

/** Wires the header to the bookings count. */
export function AppHeaderContainer() {
  const { data: bookings } = useBookings()
  return <AppHeader bookingsCount={bookings?.length ?? 0} userSwitcher={<UserSwitcherContainer />} />
}
