import { isApiError } from '../../api/errors.ts'
import { StateMessage } from './StateMessage.tsx'

/**
 * Error state for a failed request. Tells "the server is unreachable" apart from "the server said
 * no", and always offers a retry.
 */
export function QueryError({ error, title, onRetry, compact }: { error: unknown; title: string; onRetry: () => void; compact?: boolean }) {
  const offline = isApiError(error) && (error.code === 'NETWORK_ERROR' || error.status === 0)
  const body = offline
    ? 'We cannot reach the server. Check that the backend is running and try again.'
    : isApiError(error) && error.status < 500
      ? error.message
      : 'Something went wrong on our side. Please try again.'
  return (
    <div className={compact ? '[&>div]:py-8' : undefined}>
      <StateMessage title={offline ? 'Cannot reach the server' : title} body={body} actionLabel="Try again" onAction={onRetry} />
    </div>
  )
}
