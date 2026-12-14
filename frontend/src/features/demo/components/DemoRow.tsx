import type { ReactNode } from 'react'

/** One titled group of controls inside the demo panel. */
export function DemoRow({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="border-t border-hairline py-3 first:border-t-0 first:pt-0">
      <p className="text-[13px] font-semibold">{title}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-3">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}
