import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout.tsx'
import { BookingDetailPage } from './features/bookings/BookingDetailPage.tsx'
import { BookingsPage } from './features/bookings/BookingsPage.tsx'
import { CheckoutPage } from './features/checkout/CheckoutPage.tsx'
import { EventPage } from './features/event/EventPage.tsx'
import { EventsPage } from './features/events/EventsPage.tsx'
import { NotFoundPage } from './features/NotFoundPage.tsx'
import { HoldExpiredPage, PaymentFailedPage } from './features/results/ResultPage.tsx'

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <EventsPage /> },
      { path: '/events/:eventId', element: <EventPage /> },
      { path: '/events/:eventId/checkout', element: <CheckoutPage /> },
      { path: '/events/:eventId/payment-failed', element: <PaymentFailedPage /> },
      { path: '/events/:eventId/hold-expired', element: <HoldExpiredPage /> },
      { path: '/bookings', element: <BookingsPage /> },
      { path: '/bookings/:bookingId', element: <BookingDetailPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
