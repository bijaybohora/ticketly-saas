import { useNavigate } from 'react-router-dom'
import { isApiError } from '@/api/errors.ts'
import { useCreateEvent } from '@/api/hooks.ts'
import { useToast } from '@/components/feedback'
import { EventForm } from '../components/EventForm.tsx'
import { useEventForm } from '../hooks/useEventForm.ts'
import { toCreateEventRequest } from '../utils/toCreateEventRequest.ts'

/** Wires the form to the API: validate, create, then open the new event. */
export function CreateEventContainer() {
  const api = useEventForm()
  const create = useCreateEvent()
  const navigate = useNavigate()
  const toast = useToast()

  const submit = () => {
    if (!api.submitAttempt()) {
      toast({ kind: 'error', title: 'Check the form', body: 'Some fields need your attention.' })
      return
    }
    create.mutate(toCreateEventRequest(api.form), {
      onSuccess: (event) => {
        toast({ kind: 'success', title: 'Event created', body: `${event.name} is now on sale.` })
        navigate(`/events/${event.id}`)
      },
    })
  }

  const serverError = create.error ? (isApiError(create.error) ? create.error.message : 'Could not create the event. Please try again.') : undefined
  return <EventForm api={api} submitting={create.isPending} serverError={serverError} onSubmit={submit} />
}
