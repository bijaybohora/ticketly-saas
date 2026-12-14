import { useCallback, useState, type ReactNode } from 'react'
import { ToastContextProvider } from './ToastContext.ts'
import { ToastViewport } from './ToastViewport.tsx'
import type { PushToast, ToastItem } from './types.ts'

const DEFAULT_DURATION_MS = 4500
const MAX_VISIBLE = 4

let nextId = 1

/** Owns the toast queue and exposes `push` through context. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const push = useCallback<PushToast>(({ kind = 'info', title, body, durationMs = DEFAULT_DURATION_MS }) => {
    const id = nextId++
    setItems((cur) => [...cur.slice(-(MAX_VISIBLE - 1)), { id, kind, title, body }])
    setTimeout(() => setItems((cur) => cur.filter((t) => t.id !== id)), durationMs)
  }, [])

  return (
    <ToastContextProvider value={push}>
      {children}
      <ToastViewport items={items} />
    </ToastContextProvider>
  )
}
