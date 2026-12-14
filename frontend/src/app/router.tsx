import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout";
import { CreateEventPage } from "@/features/admin";
import { BookingDetailPage, BookingsPage } from "@/features/bookings";
import { CheckoutPage } from "@/features/checkout";
import { EventPage } from "@/features/event";
import { EventsPage } from "@/features/events";
import { NotFoundPage } from "@/features/not-found";
import { HoldExpiredPage, PaymentFailedPage } from "@/features/results";

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: "/", element: <EventsPage /> },
      { path: "/events/:eventId", element: <EventPage /> },
      { path: "/events/:eventId/checkout", element: <CheckoutPage /> },
      {
        path: "/events/:eventId/payment-failed",
        element: <PaymentFailedPage />,
      },
      { path: "/events/:eventId/hold-expired", element: <HoldExpiredPage /> },
      { path: "/bookings", element: <BookingsPage /> },
      { path: "/bookings/:bookingId", element: <BookingDetailPage /> },
      // Demo only: no login. See backend/src/services/admin.ts.
      { path: "/admin/events/new", element: <CreateEventPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
