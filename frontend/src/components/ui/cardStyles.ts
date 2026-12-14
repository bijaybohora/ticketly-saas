import { cn } from '@/lib/cn.ts'

export type CardTone = 'surface' | 'elevated'

const TONES: Record<CardTone, string> = {
  /** Flat grey panel. */
  surface: 'rounded-[28px] bg-surface',
  /** White panel that floats above the page. */
  elevated: 'rounded-[28px] bg-white shadow-lift ring-1 ring-hairline',
}

/** Class names for a card. Use directly on elements that cannot be a `<Card>` (e.g. motion elements). */
export const cardStyles = (tone: CardTone = 'surface', extra?: string) => cn(TONES[tone], extra)
