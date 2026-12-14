import { AnimatePresence } from 'motion/react'
import { ToastCard } from './ToastCard.tsx'
import type { ToastItem } from './types.ts'

/** Fixed top-right stack that lists the visible toasts. */
export function ToastViewport({ items }: { items: ToastItem[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-[60] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end" role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <ToastCard key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>
  )
}
