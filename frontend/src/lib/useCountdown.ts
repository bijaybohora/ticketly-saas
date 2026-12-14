import { useEffect, useRef, useState } from 'react'
import { serverNow } from '../api/clock.ts'

/** Counts down to an ISO timestamp. `onExpire` fires once when it reaches zero. */
export function useCountdown(expiresAt: string | null | undefined, onExpire?: () => void) {
  const target = expiresAt ? Date.parse(expiresAt) : null
  const [remainingMs, setRemainingMs] = useState(() => (target === null ? 0 : Math.max(0, target - serverNow())))
  const onExpireRef = useRef(onExpire)

  useEffect(() => {
    onExpireRef.current = onExpire
  })

  useEffect(() => {
    if (target === null) return
    let fired = false
    const tick = () => {
      const left = target - serverNow()
      setRemainingMs(Math.max(0, left))
      if (left <= 0 && !fired) {
        fired = true
        onExpireRef.current?.()
      }
    }
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [target])

  return { remainingMs, expired: target !== null && remainingMs <= 0 }
}
