import { useNavigate } from 'react-router-dom'
import { StateMessage } from '@/components/feedback/StateMessage.tsx'

export function NotFoundPage() {
  const navigate = useNavigate()
  return <StateMessage icon="ticket" title="Page not found" body="That page does not exist." actionLabel="Browse events" onAction={() => navigate('/')} />
}
