import type { ChangeEvent } from 'react'
import { Button } from '@/components/ui/Button.tsx'
import { TextField } from '@/components/ui/TextField.tsx'
import type { EventFormApi } from '../hooks/useEventForm.ts'
import { isSectioned, type TierForm } from '../types.ts'
import { LIMITS } from '../utils/limits.ts'
import { tierSeats } from '../utils/seatTotals.ts'
import { SectionFields } from './SectionFields.tsx'

interface Props {
  api: EventFormApi
  index: number
  tier: TierForm
}

/** One price tier. Flat layouts ask for a seat count; sectioned layouts for a list of sections. */
export function TierFields({ api, index, tier }: Props) {
  const { form } = api
  const sectioned = isSectioned(form.layout)
  const path = `tiers.${index}`
  const set = (field: keyof TierForm) => (e: ChangeEvent<HTMLInputElement>) => api.patchTier(index, { [field]: e.target.value })
  const field = (name: 'name' | 'price' | 'seats' | 'code') => ({ value: tier[name], onChange: set(name), onBlur: () => api.touch(`${path}.${name}`), error: api.error(`${path}.${name}`) })
  const sectionsError = api.error(`${path}.sections`)
  const seats = tierSeats(tier, sectioned)

  return (
    <li className="rounded-3xl bg-surface p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[17px] font-semibold">
          Tier {index + 1}
          {index === 0 && <span className="ml-2 text-xs font-normal text-ink-3">best seats</span>}
        </h3>
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" className="h-8 px-3 text-[13px]" disabled={index === 0} onClick={() => api.moveTier(index, index - 1)} aria-label={`Move tier ${index + 1} up`}>
            Up
          </Button>
          <Button type="button" variant="ghost" className="h-8 px-3 text-[13px]" disabled={index === form.tiers.length - 1} onClick={() => api.moveTier(index, index + 1)} aria-label={`Move tier ${index + 1} down`}>
            Down
          </Button>
          <Button type="button" variant="danger" className="h-8 px-3 text-[13px]" disabled={form.tiers.length === 1} onClick={() => api.removeTier(index)}>
            Remove
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <TextField label="Tier name" placeholder="VIP" maxLength={60} autoComplete="off" {...field('name')} />
        <TextField label="Price (USD)" prefix="$" inputMode="decimal" placeholder="100.00" {...field('price')} hint="Per seat." />
        {!sectioned && (
          <>
            <TextField label="Number of seats" inputMode="numeric" {...field('seats')} hint={`Up to ${LIMITS.maxFlatSeats.toLocaleString()}.`} />
            <TextField label="Seat label prefix" optional placeholder="VIP" maxLength={6} autoComplete="off" {...field('code')} hint="Seats are labelled VIP-01, VIP-02... Default: from the name." />
          </>
        )}
      </div>

      {sectioned && (
        <div className="mt-5">
          <div className="flex items-baseline justify-between">
            <h4 className="text-[13px] font-medium">Sections</h4>
            {seats > 0 && <span className="text-xs text-ink-3">{seats.toLocaleString()} seats in this tier</span>}
          </div>
          <div className="mt-2 flex flex-col gap-3">
            {tier.sections.map((s, k) => (
              <SectionFields key={s.key} api={api} tierIndex={index} sectionIndex={k} section={s} canRemove={tier.sections.length > 1} />
            ))}
          </div>
          {sectionsError && (
            <p role="alert" className="mt-2 text-xs text-bad-ink">
              {sectionsError}
            </p>
          )}
          <Button type="button" variant="secondary" className="mt-3" disabled={tier.sections.length >= LIMITS.maxSectionsPerTier} onClick={() => api.addSection(index)}>
            Add section
          </Button>
        </div>
      )}
    </li>
  )
}
