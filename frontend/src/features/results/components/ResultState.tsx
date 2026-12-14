import { motion } from 'motion/react'
import { LinkButton } from '@/components/ui/Button.tsx'
import type { IconName } from '@/components/ui/Icon.tsx'
import { IconCircle } from '@/components/ui/IconCircle.tsx'
import { PageContainer } from '@/components/ui/PageContainer.tsx'
import { PageSubtitle, PageTitle } from '@/components/ui/PageHeading.tsx'

const MotionIconCircle = motion.create(IconCircle)

const TONE_CLASS = {
  bad: 'bg-bad-soft text-bad',
  warn: 'bg-warn-soft text-warn-ink',
} as const

interface Props {
  tone: keyof typeof TONE_CLASS
  icon: IconName
  title: string
  body: string
  eventId: string
}

/** Full-page outcome (payment failed, hold expired) with a way back to the seat map. */
export function ResultState({ tone, icon, title, body, eventId }: Props) {
  return (
    <PageContainer width="md" className="flex flex-col items-center px-4 py-24 text-center">
      <MotionIconCircle
        icon={icon}
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 16 }}
        className={`h-20 w-20 ${TONE_CLASS[tone]}`}
        iconClassName="h-9 w-9"
      />
      <PageTitle size="sm" className="mt-6">
        {title}
      </PageTitle>
      <PageSubtitle className="mt-3">{body}</PageSubtitle>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <LinkButton to={`/events/${eventId}`} size="lg">
          Choose seats again
        </LinkButton>
        <LinkButton to="/" variant="secondary" size="lg">
          All events
        </LinkButton>
      </div>
    </PageContainer>
  )
}
