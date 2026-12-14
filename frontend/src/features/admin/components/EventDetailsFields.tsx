import type { EventCategory, VenueLayout } from '@/api/types.ts'
import { Card } from '@/components/ui/Card.tsx'
import { SelectField } from '@/components/ui/SelectField.tsx'
import { TextField } from '@/components/ui/TextField.tsx'
import type { EventFormApi } from '../hooks/useEventForm.ts'

const CATEGORIES: { value: EventCategory; label: string }[] = [
  { value: 'CONCERT', label: 'Concert' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'THEATRE', label: 'Theatre' },
]

const LAYOUTS: { value: VenueLayout; label: string }[] = [
  { value: 'FLAT', label: 'Flat: one seat grid per tier' },
  { value: 'AUDITORIUM', label: 'Auditorium: stage with sections below' },
  { value: 'STADIUM', label: 'Stadium: pitch with rings of stands' },
]

const LAYOUT_HINT: Record<VenueLayout, string> = {
  FLAT: 'Each tier is one plain grid of seats. No venue map.',
  AUDITORIUM: 'Tiers become rows of sections fanning out from the stage. The map position is generated.',
  STADIUM: 'Tiers become rings around the pitch, split into sections. The map position is generated.',
}

/** First card of the form: what, where, when, and which seat map to draw. */
export function EventDetailsFields({ api }: { api: EventFormApi }) {
  const { form, patch, error, touch } = api
  return (
    <Card tone="elevated" as="section" className="p-6 sm:p-8" aria-labelledby="event-details-heading">
      <h2 id="event-details-heading" className="text-[22px] font-semibold tracking-tight">
        Event details
      </h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <TextField
          fieldClassName="sm:col-span-2"
          label="Event name"
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          onBlur={() => touch('name')}
          error={error('name')}
          placeholder="Himalayan Rock Festival"
          maxLength={120}
          autoComplete="off"
        />
        <TextField
          fieldClassName="sm:col-span-2"
          label="Venue"
          value={form.venue}
          onChange={(e) => patch({ venue: e.target.value })}
          onBlur={() => touch('venue')}
          error={error('venue')}
          placeholder="Dasarath Rangasala, Kathmandu"
          maxLength={120}
          autoComplete="off"
        />
        <TextField
          label="Starts"
          type="datetime-local"
          value={form.startsAt}
          onChange={(e) => patch({ startsAt: e.target.value })}
          onBlur={() => touch('startsAt')}
          error={error('startsAt')}
          hint="In your local time zone. Stored in UTC."
        />
        <SelectField label="Category" value={form.category} onChange={(e) => patch({ category: e.target.value as EventCategory })} options={CATEGORIES} hint="Picks the icon and banner colours." />
        <SelectField
          fieldClassName="sm:col-span-2"
          label="Venue layout"
          value={form.layout}
          onChange={(e) => api.setLayout(e.target.value as VenueLayout)}
          options={LAYOUTS}
          hint={LAYOUT_HINT[form.layout]}
        />
        <TextField
          fieldClassName="sm:col-span-2"
          label="Event id (URL)"
          optional
          value={form.id}
          onChange={(e) => patch({ id: e.target.value.toLowerCase() })}
          onBlur={() => touch('id')}
          error={error('id')}
          placeholder="himalayan-rock-2027"
          hint="Used in the event link. Leave empty to generate one from the name."
          maxLength={48}
          autoComplete="off"
        />
      </div>
    </Card>
  )
}
