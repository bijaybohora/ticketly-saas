import { motion, MotionConfig } from 'motion/react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { API_MODE } from '@/api/client.ts'
import { ToastProvider } from '@/components/feedback'
import { DemoToolsContainer } from '@/features/demo'
import { AppFooter } from './AppFooter.tsx'
import { AppHeaderContainer } from './AppHeaderContainer.tsx'

/** App chrome: frosted header, animated page transitions, toasts, and (mock mode) the demo tools. */
export function AppLayout() {
  const { pathname } = useLocation()
  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
      <ToastProvider>
        <AppHeaderContainer />
        <motion.main key={pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.28, 0.11, 0.32, 1] }} className="min-h-[calc(100vh-3.5rem)]">
          <Outlet />
        </motion.main>
        <AppFooter />
        {API_MODE === 'mock' && <DemoToolsContainer />}
        <ScrollRestoration />
      </ToastProvider>
    </MotionConfig>
  )
}
