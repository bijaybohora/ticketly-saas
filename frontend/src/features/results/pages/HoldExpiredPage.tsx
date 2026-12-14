import { useParams } from 'react-router-dom'
import { ResultState } from '../components/ResultState.tsx'

/** `/events/:eventId/hold-expired` : the 3 minute timer ran out. */
export function HoldExpiredPage() {
  const { eventId = '' } = useParams()
  return <ResultState tone="warn" icon="clock" title="Your hold expired" body="The 3 minutes ran out, so the seats were released for other fans. You can try to pick them again." eventId={eventId} />
}
