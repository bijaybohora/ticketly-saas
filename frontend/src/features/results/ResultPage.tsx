import { motion } from 'motion/react'
import { useParams } from 'react-router-dom'
import { LinkButton } from '../../components/ui/Button.tsx'
import { Icon } from '../../components/ui/Icon.tsx'

function Result({ tone, icon, title, body, eventId }: { tone: 'bad' | 'warn'; icon: 'alert' | 'clock'; title: string; body: string; eventId: string }) {
  const chip = tone === 'bad' ? 'bg-bad-soft text-bad' : 'bg-warn-soft text-warn-ink'
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 360, damping: 16 }} className={`flex h-20 w-20 items-center justify-center rounded-full ${chip}`}>
        <Icon name={icon} className="h-9 w-9" />
      </motion.span>
      <h1 className="mt-6 text-[32px] font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 text-[17px] text-ink-2">{body}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <LinkButton to={`/events/${eventId}`} size="lg">Choose seats again</LinkButton>
        <LinkButton to="/" variant="secondary" size="lg">All events</LinkButton>
      </div>
    </div>
  )
}

/** `/events/:eventId/payment-failed` : the simulated payment was declined and the seats were released. */
export function PaymentFailedPage() {
  const { eventId = '' } = useParams()
  return <Result tone="bad" icon="alert" title="Payment failed" body="Your card was not charged and the seats were released. Pick them again if they are still available." eventId={eventId} />
}

/** `/events/:eventId/hold-expired` : the 3 minute timer ran out. */
export function HoldExpiredPage() {
  const { eventId = '' } = useParams()
  return <Result tone="warn" icon="clock" title="Your hold expired" body="The 3 minutes ran out, so the seats were released for other fans. You can try to pick them again." eventId={eventId} />
}
