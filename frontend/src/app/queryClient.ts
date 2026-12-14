import { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/api/errors.ts'

export const queryClient = new QueryClient({
  defaultOptions: {
    // Always try the request: when the browser reports offline we want a clear error state, not a
    // query that stays paused (and a skeleton that never goes away).
    mutations: { networkMode: 'always' },
    queries: {
      networkMode: 'always',
      // Retry network blips and 5xx once; a 4xx (not found, validation) will not change on retry.
      retry: (count, err) => count < 1 && !(isApiError(err) && err.status >= 400 && err.status < 500),
      refetchOnWindowFocus: true,
      staleTime: 2_000,
    },
  },
})
