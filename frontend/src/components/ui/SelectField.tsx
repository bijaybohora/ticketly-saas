import { useId, type ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/cn.ts'
import { FormField } from './FormField.tsx'
import { describedBy, inputClass } from './formStyles.ts'

interface Option {
  value: string
  label: string
}

type Props = Omit<ComponentPropsWithoutRef<'select'>, 'id' | 'children'> & {
  label: string
  options: readonly Option[]
  optional?: boolean
  hint?: string
  error?: string
  fieldClassName?: string
}

/** Labelled native select with hint and error message. */
export function SelectField({ label, options, optional, hint, error, fieldClassName, className, ...select }: Props) {
  const id = useId()
  return (
    <FormField id={id} label={label} optional={optional} hint={hint} error={error} className={fieldClassName}>
      <select id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, error, hint)} className={cn(inputClass(!!error), 'appearance-none bg-[length:16px] bg-[right_0.9rem_center] bg-no-repeat pr-10', className)} style={{ backgroundImage: CHEVRON }} {...select}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FormField>
  )
}

const CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2386868b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`
