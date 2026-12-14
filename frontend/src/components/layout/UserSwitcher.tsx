import { motion } from 'motion/react'
import { MOCK_USERS, setCurrentUserId, useCurrentUser } from '../../api/session.ts'
import { cn } from '../../lib/cn.ts'

/** Segmented control to act as another mock user (no auth). The thumb glides between users. */
export function UserSwitcher() {
  const current = useCurrentUser()
  return (
    <div role="radiogroup" aria-label="Act as user" className="relative flex rounded-full bg-black/[0.06] p-0.5">
      {MOCK_USERS.map((u) => {
        const active = u.id === current.id
        return (
          <button
            key={u.id}
            role="radio"
            aria-checked={active}
            title={`Act as ${u.name}`}
            onClick={() => setCurrentUserId(u.id)}
            className="relative flex h-8 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium sm:px-3"
          >
            {active && (
              <motion.span layoutId="user-thumb" className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.15)]" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
            )}
            <span className={cn('relative flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold', active ? 'bg-accent text-white' : 'bg-black/10 text-ink-2')}>{u.name[0]}</span>
            <span className={cn('relative hidden sm:inline', active ? 'text-ink' : 'text-ink-2')}>{u.name}</span>
          </button>
        )
      })}
    </div>
  )
}
