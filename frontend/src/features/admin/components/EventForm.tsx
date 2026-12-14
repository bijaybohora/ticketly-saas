import type { FormEvent } from 'react'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { Icon } from '@/components/ui/Icon.tsx'
import { Spinner } from '@/components/ui/Spinner.tsx'
import type { EventFormApi } from '../hooks/useEventForm.ts'
import { eventSeats } from '../utils/seatTotals.ts'
import { EventDetailsFields } from './EventDetailsFields.tsx'
import { TierList } from './TierList.tsx'

interface Props {
  api: EventFormApi
  submitting: boolean
  /** Message from the server when the last submit failed. */
  serverError?: string
  onSubmit: () => void
}

/** The whole create-event form: details, tiers, and a submit bar with a short summary. */
export function EventForm({ api, submitting, serverError, onSubmit }: Props) {
  const { form } = api
  const seats = eventSeats(form)
  const handle = (e: FormEvent) => {
    e.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={handle} noValidate className="flex flex-col gap-6">
      <EventDetailsFields api={api} />
      <TierList api={api} />

      <Card tone="surface" className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <p className="text-[15px] text-ink-2">
          {form.tiers.length} {form.tiers.length === 1 ? 'tier' : 'tiers'}
          {seats > 0 && <>, {seats.toLocaleString()} seats. All seats start available.</>}
        </p>
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? <Spinner /> : <Icon name="ticket" className="h-5 w-5" />}
          {submitting ? 'Creating...' : 'Create event'}
        </Button>
      </Card>

      {serverError && (
        <p role="alert" className="rounded-2xl bg-bad-soft px-4 py-3 text-[15px] text-bad-ink">
          {serverError}
        </p>
      )}
    </form>
  )
}
