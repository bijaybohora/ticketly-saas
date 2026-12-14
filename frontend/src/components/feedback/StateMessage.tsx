import { motion } from 'motion/react'
import { Button } from '@/components/ui/Button.tsx'
import type { IconName } from '@/components/ui/Icon.tsx'
import { IconCircle } from '@/components/ui/IconCircle.tsx'

/** Centered empty or error state with an optional action. */
export function StateMessage({
  icon = 'alert',
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon?: IconName
  title: string
  body?: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-sm flex-col items-center py-20 text-center">
      <IconCircle icon={icon} className="h-14 w-14 bg-surface text-ink-2" iconClassName="h-6 w-6" />
      <h2 className="mt-5 text-xl font-semibold tracking-tight">{title}</h2>
      {body && <p className="mt-2 text-[15px] text-ink-2">{body}</p>}
      {actionLabel && onAction && (
        <Button variant="secondary" className="mt-6" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </motion.div>
  )
}
