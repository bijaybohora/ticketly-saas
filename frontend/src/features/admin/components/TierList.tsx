import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import type { EventFormApi } from '../hooks/useEventForm.ts'
import { isSectioned } from '../types.ts'
import { LIMITS } from '../utils/limits.ts'
import { TierFields } from './TierFields.tsx'

/** Second card of the form: the price tiers, best seats first. */
export function TierList({ api }: { api: EventFormApi }) {
  const { form } = api
  const tiersError = api.error('tiers')
  return (
    <Card tone="elevated" as="section" className="p-6 sm:p-8" aria-labelledby="event-tiers-heading">
      <h2 id="event-tiers-heading" className="text-[22px] font-semibold tracking-tight">
        Tiers and seats
      </h2>
      <p className="mt-1 text-[15px] text-ink-2">
        {isSectioned(form.layout)
          ? 'Each tier is a ring or level of the venue, made of sections. Put the best seats first.'
          : 'Each tier is its own block of seats with one price. Put the best seats first.'}
      </p>

      <ul className="mt-5 flex flex-col gap-4">
        {form.tiers.map((t, i) => (
          <TierFields key={t.key} api={api} index={i} tier={t} />
        ))}
      </ul>

      {tiersError && (
        <p role="alert" className="mt-3 text-sm text-bad-ink">
          {tiersError}
        </p>
      )}
      <Button type="button" variant="secondary" className="mt-4" disabled={form.tiers.length >= LIMITS.maxTiers} onClick={api.addTier}>
        Add tier
      </Button>
    </Card>
  )
}
