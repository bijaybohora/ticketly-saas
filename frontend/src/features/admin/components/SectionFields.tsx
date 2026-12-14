import type { ChangeEvent } from 'react'
import { Button } from '@/components/ui/Button.tsx'
import { TextField } from '@/components/ui/TextField.tsx'
import type { EventFormApi } from '../hooks/useEventForm.ts'
import type { SectionForm } from '../types.ts'
import { sectionSeats } from '../utils/seatTotals.ts'

interface Props {
  api: EventFormApi
  tierIndex: number
  sectionIndex: number
  section: SectionForm
  /** A tier needs at least one section, so the last one cannot be removed. */
  canRemove: boolean
}

/** One section of a sectioned tier: a block of rows x seats on the venue map. */
export function SectionFields({ api, tierIndex, sectionIndex, section, canRemove }: Props) {
  const path = `tiers.${tierIndex}.sections.${sectionIndex}`
  const set = (field: keyof SectionForm) => (e: ChangeEvent<HTMLInputElement>) => api.patchSection(tierIndex, sectionIndex, { [field]: e.target.value })
  const field = (name: keyof SectionForm) => ({ value: section[name], onChange: set(name), onBlur: () => api.touch(`${path}.${name}`), error: api.error(`${path}.${name}`) })
  const seats = sectionSeats(section)

  return (
    <div className="rounded-2xl bg-surface-2 p-4 ring-1 ring-hairline">
      <div className="grid gap-3 sm:grid-cols-[1fr_96px_96px_96px]">
        <TextField label="Section name" placeholder="Lower Bowl North" maxLength={60} autoComplete="off" {...field('name')} />
        <TextField label="Rows" inputMode="numeric" {...field('rows')} />
        <TextField label="Seats per row" inputMode="numeric" {...field('seatsPerRow')} />
        <TextField label="Map code" optional placeholder="LBN" maxLength={6} autoComplete="off" {...field('code')} />
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-ink-3">
        <span>{seats > 0 ? `${seats.toLocaleString()} seats` : 'Seats = rows x seats per row'}</span>
        {canRemove && (
          <Button type="button" variant="ghost" className="h-8 px-3 text-[13px]" onClick={() => api.removeSection(tierIndex, sectionIndex)}>
            Remove section
          </Button>
        )}
      </div>
    </div>
  )
}
