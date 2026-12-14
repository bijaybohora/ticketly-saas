import { IconCircle } from '@/components/ui/IconCircle.tsx'

/** Placeholder shown before any seat is selected. */
export function EmptySelection() {
  return (
    <div className="rounded-2xl border border-dashed border-line p-8 text-center">
      <IconCircle icon="ticket" className="mx-auto h-12 w-12 bg-surface text-ink-2" iconClassName="h-5 w-5" />
      <p className="mt-3 text-[15px] font-semibold">No seats selected</p>
      <p className="mt-1 text-sm text-ink-2">Tap a green seat to add it.</p>
    </div>
  )
}
