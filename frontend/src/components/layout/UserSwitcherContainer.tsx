import { MOCK_USERS, setCurrentUserId, useCurrentUser } from '@/api/session.ts'
import { UserSwitcher } from './UserSwitcher.tsx'

/** Connects the switcher to the mock session. */
export function UserSwitcherContainer() {
  const current = useCurrentUser()
  return <UserSwitcher users={MOCK_USERS} currentId={current.id} onSelect={setCurrentUserId} />
}
