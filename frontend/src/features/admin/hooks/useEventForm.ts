import { useMemo, useState } from 'react'
import type { VenueLayout } from '@/api/types.ts'
import { isSectioned, type EventFormState, type FormErrors, type SectionForm, type TierForm } from '../types.ts'
import { LIMITS } from '../utils/limits.ts'
import { validateEventForm } from '../utils/validateEventForm.ts'

const newKey = () => crypto.randomUUID()

const newSection = (): SectionForm => ({ key: newKey(), name: '', rows: '5', seatsPerRow: '10', code: '' })
const newTier = (layout: VenueLayout): TierForm => ({
  key: newKey(),
  name: '',
  price: '',
  seats: '50',
  code: '',
  sections: isSectioned(layout) ? [newSection()] : [],
})

const initialState = (): EventFormState => ({
  id: '',
  name: '',
  venue: '',
  startsAt: '',
  category: 'CONCERT',
  layout: 'FLAT',
  tiers: [newTier('FLAT')],
})

const move = <T>(list: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  next.splice(to, 0, next.splice(from, 1)[0])
  return next
}

/**
 * State, validation and editing actions of the create-event form.
 * Errors are shown for a field once it was left (touched) or after the first submit attempt.
 */
export function useEventForm() {
  const [form, setForm] = useState<EventFormState>(initialState)
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set())
  const [attempted, setAttempted] = useState(false)

  const errors: FormErrors = useMemo(() => validateEventForm(form), [form])
  const visible = (path: string) => (attempted || touched.has(path) ? errors[path] : undefined)

  const patch = (changes: Partial<EventFormState>) => setForm((f) => ({ ...f, ...changes }))
  const patchTier = (i: number, changes: Partial<TierForm>) =>
    setForm((f) => ({ ...f, tiers: f.tiers.map((t, k) => (k === i ? { ...t, ...changes } : t)) }))
  const patchSection = (i: number, k: number, changes: Partial<SectionForm>) =>
    setForm((f) => ({
      ...f,
      tiers: f.tiers.map((t, ti) => (ti === i ? { ...t, sections: t.sections.map((s, si) => (si === k ? { ...s, ...changes } : s)) } : t)),
    }))

  return {
    form,
    errors,
    /** Error to show for a field path, or undefined while the user has not reached it yet. */
    error: visible,
    isValid: Object.keys(errors).length === 0,
    touch: (path: string) => setTouched((t) => (t.has(path) ? t : new Set(t).add(path))),
    /** Marks the form as submitted so every error shows. Returns true when the form is valid. */
    submitAttempt: () => {
      setAttempted(true)
      return Object.keys(errors).length === 0
    },

    patch,
    /** Switching layout keeps what was typed, but sectioned layouts need at least one section per tier. */
    setLayout: (layout: VenueLayout) =>
      setForm((f) => ({
        ...f,
        layout,
        tiers: f.tiers.map((t) => (isSectioned(layout) && t.sections.length === 0 ? { ...t, sections: [newSection()] } : t)),
      })),

    patchTier,
    addTier: () => setForm((f) => (f.tiers.length >= LIMITS.maxTiers ? f : { ...f, tiers: [...f.tiers, newTier(f.layout)] })),
    removeTier: (i: number) => setForm((f) => ({ ...f, tiers: f.tiers.filter((_, k) => k !== i) })),
    moveTier: (i: number, to: number) => setForm((f) => ({ ...f, tiers: move(f.tiers, i, to) })),

    patchSection,
    addSection: (i: number) =>
      setForm((f) => ({
        ...f,
        tiers: f.tiers.map((t, k) => (k === i && t.sections.length < LIMITS.maxSectionsPerTier ? { ...t, sections: [...t.sections, newSection()] } : t)),
      })),
    removeSection: (i: number, k: number) =>
      setForm((f) => ({ ...f, tiers: f.tiers.map((t, ti) => (ti === i ? { ...t, sections: t.sections.filter((_, si) => si !== k) } : t)) })),
  }
}

export type EventFormApi = ReturnType<typeof useEventForm>
