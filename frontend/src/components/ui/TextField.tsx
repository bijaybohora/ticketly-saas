import { useId, type ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/cn.ts'
import { FormField } from './FormField.tsx'
import { describedBy, inputClass } from './formStyles.ts'

type Props = Omit<ComponentPropsWithoutRef<'input'>, 'id'> & {
  label: string
  optional?: boolean
  hint?: string
  error?: string
  /** Text shown before the value inside the box, e.g. "$". */
  prefix?: string
  /** Classes for the whole field (label + input), e.g. column spans. */
  fieldClassName?: string
}

/** Labelled text / number / datetime input with hint and error message. */
export function TextField({ label, optional, hint, error, prefix, fieldClassName, className, ...input }: Props) {
  const id = useId()
  return (
    <FormField id={id} label={label} optional={optional} hint={hint} error={error} className={fieldClassName}>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[15px] text-ink-3">{prefix}</span>}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={cn(inputClass(!!error), prefix && 'pl-7', className)}
          {...input}
        />
      </div>
    </FormField>
  )
}
