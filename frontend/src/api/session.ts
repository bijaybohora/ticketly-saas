import { useSyncExternalStore } from 'react'

/**
 * Mock "who am I". There is no auth: the backend just trusts the `x-user-id` header, so two
 * browser tabs (or the header user switcher) can compete for the same seat.
 */
export interface MockUser {
  id: string
  name: string
}

export const MOCK_USERS: MockUser[] = [
  { id: 'alice', name: 'Alice' },
  { id: 'bob', name: 'Bob' },
  { id: 'carol', name: 'Carol' },
]

const STORAGE_KEY = 'ticketly-user'
const listeners = new Set<() => void>()

let currentUserId: string = (() => {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
  return MOCK_USERS.some((u) => u.id === saved) ? (saved as string) : MOCK_USERS[0].id
})()

export const getCurrentUserId = () => currentUserId

export function setCurrentUserId(id: string) {
  if (id === currentUserId) return
  currentUserId = id
  try {
    localStorage.setItem(STORAGE_KEY, id)
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** React hook: re-renders when the user is switched. Also used as a query-key part. */
export function useCurrentUser(): MockUser {
  const id = useSyncExternalStore(subscribe, getCurrentUserId)
  return MOCK_USERS.find((u) => u.id === id) ?? MOCK_USERS[0]
}
