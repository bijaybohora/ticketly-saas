import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { AppError } from "./errors.js";
import * as admin from "./services/admin.js";
import * as bookings from "./services/bookings.js";
import * as catalog from "./services/catalog.js";
import * as holds from "./services/holds.js";

/**
 * Mock identity: there is no auth, the caller names itself with the `x-user-id` header
 * (the frontend user switcher sets it). Two browser tabs with different ids compete for seats.
 */
function userId(req: Request): string {
  const id = req.header("x-user-id")?.trim();
  if (!id || !/^[\w-]{1,64}$/.test(id)) {
    throw new AppError(400, "VALIDATION_ERROR", "Missing or invalid x-user-id header.");
  }
  return id;
}

function parse<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError(400, "VALIDATION_ERROR", result.error.issues[0]?.message ?? "Invalid request.");
  }
  return result.data;
}

const holdBody = z.object({
  seatIds: z.array(z.string().min(1), "seatIds must be a list").min(1, "Select at least one seat.").max(200, "Too many seats in one request."),
});
const payBody = z.object({
  idempotencyKey: z.string("idempotencyKey is required.").min(8, "idempotencyKey is too short.").max(100),
  simulateFailure: z.boolean().optional(),
});

export function apiRouter(): Router {
  const r = Router();

  r.get("/events", async (_req, res) => void res.json(await catalog.listEvents()));
  r.get("/events/:eventId", async (req, res) => void res.json(await catalog.getEvent(req.params.eventId)));
  r.get("/events/:eventId/sections/:sectionId/seats", async (req, res) => {
    res.json(await catalog.getSeats(userId(req), req.params.eventId, req.params.sectionId));
  });

  r.get("/events/:eventId/hold", async (req, res) => void res.json(await holds.getHold(userId(req), req.params.eventId)));
  r.post("/events/:eventId/hold", async (req, res) => {
    const { seatIds } = parse(holdBody, req.body);
    res.status(201).json(await holds.createHold(userId(req), req.params.eventId, seatIds));
  });
  r.delete("/events/:eventId/hold", async (req, res) => {
    await holds.releaseHold(userId(req), req.params.eventId);
    res.status(204).end();
  });
  r.post("/events/:eventId/hold/pay", async (req, res) => {
    const body = parse(payBody, req.body);
    res.status(201).json(await bookings.payHold(userId(req), req.params.eventId, body.idempotencyKey, { simulateFailure: body.simulateFailure }));
  });

  // Demo only: no auth on this route (see services/admin.ts).
  r.post("/admin/events", async (req, res) => {
    res.status(201).json(await admin.createEvent(parse(admin.createEventBody, req.body)));
  });

  r.get("/bookings", async (req, res) => void res.json(await bookings.listBookings(userId(req))));
  r.get("/bookings/:bookingId", async (req, res) => void res.json(await bookings.getBooking(userId(req), req.params.bookingId)));

  return r;
}

/** Unknown route -> JSON 404 in the same envelope as every other error. */
export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, "INTERNAL_ERROR", "Route not found."));
}

/** Last middleware: AppError -> its status and body; anything else -> 500 without leaking details. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    res.status(err.status).json(err.toBody());
    return;
  }
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json(new AppError(400, "VALIDATION_ERROR", "Request body is not valid JSON.").toBody());
    return;
  }
  console.error(err);
  res.status(500).json(new AppError(500, "INTERNAL_ERROR", "Something went wrong.").toBody());
}
