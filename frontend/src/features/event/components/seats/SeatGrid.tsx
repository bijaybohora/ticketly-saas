import type { ReactNode } from 'react'

/** Plain auto-filling grid of seat cells (or their skeletons). */
export function SeatGrid({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <div className="mt-6 grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(40px, 1fr))' }} aria-busy={busy}>
      {children}
    </div>
  )
}
