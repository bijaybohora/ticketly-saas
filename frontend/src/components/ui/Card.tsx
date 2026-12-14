import type { ComponentPropsWithoutRef } from 'react'
import { cardStyles, type CardTone } from './cardStyles.ts'

type Props = ComponentPropsWithoutRef<'div'> & {
  tone?: CardTone
  /** Semantic element to render. */
  as?: 'div' | 'section' | 'aside'
}

/** Large rounded panel: the container block used across pages. Padding comes from `className`. */
export function Card({ tone = 'surface', as: Tag = 'div', className, ...props }: Props) {
  return <Tag className={cardStyles(tone, className)} {...props} />
}
