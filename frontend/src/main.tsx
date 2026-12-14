import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { isApiError } from './api/errors.ts'
import './index.css'
import { router } from './routes.tsx'

const queryClient = new QueryClient({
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
