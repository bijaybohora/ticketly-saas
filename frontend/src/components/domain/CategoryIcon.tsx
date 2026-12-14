import type { EventCategory } from '@/api/types.ts'
import { Icon, type IconName } from '@/components/ui/Icon.tsx'

const ICON_BY_CATEGORY: Record<EventCategory, IconName> = {
  CONCERT: 'music',
  SPORTS: 'trophy',
  THEATRE: 'mic',
}

/** The icon that represents an event category. */
export function CategoryIcon({ category, className, strokeWidth }: { category: EventCategory; className?: string; strokeWidth?: number }) {
  return <Icon name={ICON_BY_CATEGORY[category]} className={className} strokeWidth={strokeWidth} />
}
