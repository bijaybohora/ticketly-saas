# Ticketly: seat-based ticket booking

## Demo

[Watch the demo walkthrough on Loom](https://www.loom.com/share/55e76534d52d400ca2989106847ed36a)

A small but complete ticket booking app for concerts, sports and theatre events. Users pick exact seats on a venue map, the seats are **held for 3 minutes** while they pay, and the system guarantees that **one seat can never be sold twice**, even when many people click the same seat at the same moment.

- **Frontend:** React + TypeScript (Vite), Apple-style light UI
- **Backend:** Node.js + Express + TypeScript, Prisma, PostgreSQL
- **No login:** users are mocked (Alice, Bob, Carol). Payments are simulated. All prices are in USD.

> New here? Jump to [Quick start](#2-quick-start-5-minutes), then read [How the app works](#5-how-the-app-works) to try the interesting parts (two users fighting for one seat, an expiring hold, a failed payment).

---

## Table of contents

1. [What you get](#1-what-you-get)
2. [Quick start (5 minutes)](#2-quick-start-5-minutes)
3. [Backend: step by step](#3-backend-step-by-step)
4. [Frontend: step by step](#4-frontend-step-by-step)
5. [How the app works](#5-how-the-app-works)
6. [Running the tests](#6-running-the-tests)
7. [Project structure](#7-project-structure)
8. [API reference](#8-api-reference)
9. [How double booking is prevented](#9-how-double-booking-is-prevented)
10. [Data model](#10-data-model)
11. [Design decisions and trade-offs](#11-design-decisions-and-trade-offs)
12. [Scaling discussion](#12-scaling-discussion)
13. [Troubleshooting](#13-troubleshooting)
14. [Command cheat sheet](#14-command-cheat-sheet)

---

## 1. What you get

| Area         | What it does                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Events       | Four demo events with different tiers and prices (a flat concert, a stadium, an auditorium, and a sold-out concert)                              |
| Seat maps    | Three venue layouts chosen per event: `FLAT` (grid per tier), `STADIUM` (rings around a pitch), `AUDITORIUM` (sections fanning out from a stage) |
| Availability | Live counts per event, tier and section. Colours show how fast a section is filling: available, filling fast, almost gone, sold out              |
| Holds        | Picking seats reserves them for 3 minutes with a countdown. Nobody else can take them while the hold is live                                     |
| Payment      | Simulated. About 10% fail at random, and you can force a failure from the checkout page                                                          |
| Bookings     | Confirmation page and a list of your bookings, with a price snapshot taken at purchase time                                                      |
| Users        | A header switcher acts as Alice, Bob or Carol (sent as an `x-user-id` header). Open two tabs as different users to see seat conflicts            |
| UI states    | Skeleton loading, error and empty states on every screen                                                                                         |
| Admin        | Extra, demo only (no login): a form at `/admin/events/new` that creates a full event with tiers, sections and seats. See [5.4](#54-admin-create-an-event) |

---

## 2. Quick start (5 minutes)

You need three things installed first:

| Tool           | Version                                      | Check            |
| -------------- | -------------------------------------------- | ---------------- |
| Node.js        | 20 or newer (built with 22)                  | `node -v`        |
| Yarn (classic) | 1.x                                          | `yarn -v`        |
| PostgreSQL     | 14 or newer (built with 17), running locally | `psql --version` |

Then, from the project root, use **three terminals**:

```bash
# Terminal 1: database + backend
createdb ticket_booking                      # skip if it already exists
cd backend
cp .env.example .env                         # edit DATABASE_URL if your Postgres login differs
yarn install
yarn prisma migrate deploy                   # create the tables
yarn db:seed                                 # load the demo events and seats
yarn dev                                     # API on http://localhost:4000

# Terminal 2: frontend
cd frontend
yarn install
yarn dev                                     # app on http://localhost:5173
```

Open **http://localhost:5173**. You should see four events. Done.

Extra: the admin page for creating your own event is at **http://localhost:5173/admin/events/new** (no login, demo only; see [5.4](#54-admin-create-an-event)).

If something fails, see [Troubleshooting](#13-troubleshooting).

---

## 3. Backend: step by step

All commands run inside `backend/`.

### 3.1 Install and start PostgreSQL

macOS (Homebrew):

```bash
brew install postgresql@17
brew services start postgresql@17
```

Linux (Debian/Ubuntu): `sudo apt install postgresql` then `sudo service postgresql start`.
Docker alternative:

```bash
docker run --name ticket-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:17
```

Create the database (any name works, but it must match `DATABASE_URL`):

```bash
createdb ticket_booking
# with Docker: docker exec ticket-pg createdb -U postgres ticket_booking
```

### 3.2 Configure the environment

```bash
cd backend
cp .env.example .env
```

`.env` holds the connection string and the port:

```ini
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ticket_booking?schema=public"
PORT=4000
```

Change user, password, host or database name to match your local Postgres. `.env` is git-ignored.

Optional tuning (defaults shown, add to `.env` only if you want to change them):

| Variable               | Default | Meaning                                         |
| ---------------------- | ------- | ----------------------------------------------- |
| `HOLD_SECONDS`         | `180`   | How long a hold keeps seats reserved            |
| `PAYMENT_FAILURE_RATE` | `0.1`   | Share of simulated payments that fail at random |
| `PAYMENT_DELAY_MS`     | `500`   | Fake payment provider latency                   |

### 3.3 Install dependencies

```bash
yarn install
```

This also generates the Prisma client. If you ever see "`@prisma/client` did not initialize", run `yarn db:generate`.

### 3.4 Create the tables (migrations)

```bash
yarn prisma migrate deploy
```

This applies every migration in `backend/prisma/migrations/` (the schema, venue layouts, and database safety rules). Use `yarn db:migrate` instead when you are _changing_ the schema during development.

### 3.5 Load the demo data

```bash
yarn db:seed
```

Creates 4 events, 12 tiers, 26 sections and 640 seats. To make contention easy to test, only **3 seats per tier** start available and everything else is booked. The seed **wipes and recreates** all events, seats and bookings, so you can re-run it any time to reset the demo.

| Event                       | Layout       | Tiers (USD)                                                            |
| --------------------------- | ------------ | ---------------------------------------------------------------------- |
| Himalayan Rock Festival     | `FLAT`       | VIP $100, Front Row $50, General Admission $10                         |
| Everest Champions Cup Final | `STADIUM`    | Executive Box $250, Lower Bowl $90, Upper Bowl $45, Family Stand $25   |
| Indie Night Live            | `AUDITORIUM` | Orchestra $90, Mezzanine $60, Balcony $35                              |
| Jazz Under the Himalayas    | `FLAT`       | Premium $120, Standard $60 (everything sold out, to review that state) |

Events and prices live in `backend/prisma/seed-data.ts`. Edit that file and re-run the seed to change them. Set `SEED_FREE_SEATS_PER_TIER=10 yarn db:seed` for more free seats.

### 3.6 Start the API

```bash
yarn dev          # watch mode, restarts on file changes
# or: yarn start  # run once
```

Check it:

```bash
curl http://localhost:4000/api/health
# {"status":"ok","db":"up"}

curl http://localhost:4000/api/events | head -c 300
```

### 3.7 Backend scripts

| Script             | What it does                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| `yarn dev`         | Start the API with auto-restart                                                                               |
| `yarn start`       | Start the API once                                                                                            |
| `yarn typecheck`   | TypeScript check, no output files                                                                             |
| `yarn test`        | Run the test suite (needs Postgres, see [section 6](#6-running-the-tests))                                    |
| `yarn demo:race`   | Live demo of the race conditions and how they are prevented ([section 9](#9-how-double-booking-is-prevented)) |
| `yarn db:migrate`  | Create/apply a migration while developing the schema                                                          |
| `yarn db:generate` | Regenerate the Prisma client                                                                                  |
| `yarn db:seed`     | Reset and load demo data                                                                                      |
| `yarn db:studio`   | Browse the database in a web UI                                                                               |

---

## 4. Frontend: step by step

All commands run inside `frontend/`.

### 4.1 Install and start

```bash
cd frontend
yarn install
yarn dev
```

Open **http://localhost:5173**. The backend must be running on port 4000.

### 4.2 How it talks to the backend

The Vite dev server **proxies `/api` to `http://localhost:4000`** (see `vite.config.ts`), so the browser only ever sees one origin and there is no CORS setup to do.

The data source is chosen by `VITE_API_MODE` (copy `frontend/.env.example` to `frontend/.env` to change it):

| Value            | Behaviour                                                                                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `http` (default) | Real backend and Postgres                                                                                                                                                                                                                         |
| `mock`           | An in-browser fake server that follows the same rules, saved in `localStorage`. No backend needed. A **Demo** button appears (bottom left) to expire the hold, make a rival grab your seat, fail the next payment, or change how full an event is |

Optional: `VITE_API_BASE_URL` overrides the API base (default `/api`), for example to point at a deployed backend.

### 4.3 Frontend scripts

| Script         | What it does                                         |
| -------------- | ---------------------------------------------------- |
| `yarn dev`     | Dev server with hot reload                           |
| `yarn build`   | Type-check and produce a production build in `dist/` |
| `yarn preview` | Serve the production build locally                   |
| `yarn lint`    | Lint with oxlint                                     |

### 4.4 Where things live

```text
frontend/src/
  app/          entry wiring: router.tsx (all routes), queryClient.ts, AppProviders.tsx
  api/          contract (types.ts), HTTP client, in-browser mock, React Query hooks
  components/   shared, reusable blocks
    ui/           generic primitives: Button, Card, Icon, PageContainer, BackLink, BottomSheet...
    domain/       ticketing blocks: PriceTag, TotalRow, TierLineHeader, SeatTag, LevelBadge...
    feedback/     StateMessage, QueryError, Skeleton, toast/
    layout/       app shell: AppLayout, AppHeader, MainNav, UserSwitcher, AppFooter
  features/     one folder per screen (see below): events, event, checkout, results,
                bookings, admin (create event), demo, not-found
  domain/       business rules with no UI: availability levels, hold length, venue geometry
  hooks/        shared hooks (useCountdown)
  lib/          pure helpers: cn, format/ (money, dates)
  state/        the seat selection store
  index.css     design tokens (Apple blue, white canvas) via Tailwind v4 @theme
```

Imports use the `@/` alias for `src/` (set in `tsconfig.app.json` and `vite.config.ts`), e.g. `import { Button } from '@/components/ui/Button.tsx'`.

Each feature follows the same **page → container → component** pattern:

```text
features/<feature>/
  pages/        route entry: reads URL params, renders one container
  containers/   fetches data, owns state and actions, picks loading / error / empty states
  components/   presentational: props in, markup out, no data fetching
  hooks/        behaviour a container needs (e.g. useHoldSeats, useCheckoutSession)
  utils/        pure helpers (e.g. groupHoldItems)
  index.ts      public API: what routes may import
```

Only containers talk to the API hooks and the selection store; components stay easy to reuse and read.

Routes: `/` events, `/events/:id` seat map (`?section=` opens one section), `/events/:id/checkout`, `/events/:id/payment-failed`, `/events/:id/hold-expired`, `/bookings`, `/bookings/:id`, and the demo-only admin route `/admin/events/new` (form in `features/admin`, linked from the footer).

---

## 5. How the app works

### 5.1 A normal purchase

1. Open **Himalayan Rock Festival** and tick a few green seats. The summary on the right shows a live total.
2. Click **Hold seats for 3:00**. The server reserves them and you land on checkout with a countdown ring.
3. Click **Pay**. After the simulated payment you get a confirmation. The seats are now booked for good.

### 5.2 Things worth trying

| Try this                                                                               | What you should see                                                                                                               |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Open the same event in **two tabs**, switch one to Bob, and hold the same seat in both | The second person gets "Someone got there first", nothing is reserved for them, and the lost seat is removed from their selection |
| As Alice, hold seats, then switch to Bob and open the event                            | Alice's seats appear hatched ("held by someone else") for Bob                                                                     |
| Let the 3-minute timer reach zero (or run the backend with `HOLD_SECONDS=15`)          | You are sent to "Your hold expired" and the seats are free again for anyone                                                       |
| On checkout, tick **Demo: make this payment fail** and pay                             | "Payment failed" page, and the seats are released                                                                                 |
| Click **Pay** twice quickly                                                            | One booking only (idempotency key)                                                                                                |
| Open **Jazz Under the Himalayas**                                                      | Sold-out state                                                                                                                    |
| Stop the backend and reload                                                            | "Cannot reach the server" with a Try again button                                                                                 |
| Open `/admin/events/new` (footer link), fill the form and click **Create event**       | You land on the new event's seat map; it also appears on the home page, and its seats can be held and paid                         |

### 5.3 Who is the user?

There is no login. The header switcher stores Alice/Bob/Carol and the frontend sends it on every request as `x-user-id`. Bookings and holds belong to that id. Switching user shows that user's bookings and holds.

### 5.4 Admin: create an event

Open **http://localhost:5173/admin/events/new** (also linked from the page footer). **There is no login: this is a demo-only route** and `POST /api/admin/events` is unauthenticated. A real system would restrict it to an admin role and record who created the event.

| Field                                  | Required | Notes                                                                                              |
| -------------------------------------- | -------- | -------------------------------------------------------------------------------------------------- |
| Name, venue, start time                | yes      | Start time must be in the future (entered in local time, stored in UTC)                            |
| Category, venue layout                 | yes      | `FLAT`, `AUDITORIUM` or `STADIUM`. The layout decides which seat map the UI draws                  |
| Tiers (name, price in USD)             | yes      | 1 to 8 tiers, best seats first. The order becomes `sortOrder`                                      |
| Seat count (`FLAT`)                    | yes      | 1 to 2000 seats per tier                                                                           |
| Sections (`AUDITORIUM`/`STADIUM`)      | yes      | 1 to 12 per tier: name, rows (1 to 26), seats per row (1 to 40). Max 5000 seats per event          |
| Event id, seat label prefix, map code  | optional | Defaults: slug of the name plus a short suffix, letters from the tier name, initials of the section name |

Seats, section map positions (ring radii and angles) and ids are generated with the same conventions as the seed, in one transaction, and every seat starts `AVAILABLE`. The new event appears on the home page straight away and can be held and paid like any other.

The page needs the real backend (`VITE_API_MODE=http`, the default); in `mock` mode it shows an error instead of creating the event.

No new columns were added. Ideas for a fuller event model (description, banner image, doors time, time zone, DRAFT/PUBLISHED status, sale window, per-tier descriptions, audit fields) are listed as comments in `backend/prisma/schema.prisma` and `backend/src/services/admin.ts`.

---

## 6. Running the tests

Backend tests run against your **real local Postgres** (the one in `backend/.env`). Every test file creates its own temporary event and deletes it afterwards, so your demo data is not touched.

```bash
cd backend
yarn test
```

What is covered (28 tests):

- **Concurrency:** 25 users racing for one seat produce exactly one winner; overlapping multi-seat requests in opposite order produce one winner, no partial holds and no deadlock; a losing request holds nothing
- **Holds:** server-side pricing, per-user seat status, expired holds can be taken by others, release is idempotent, one active hold per user per event
- **Payment:** success books seats with a price snapshot; the same idempotency key (even 3 concurrent calls) makes one booking; failed payment frees the seats; paying after expiry returns 410
- **Database safety net:** impossible seat states and a seat in two bookings are rejected by Postgres itself
- **HTTP contract:** error format, status codes and the hold-to-pay flow over real HTTP
- **Admin create event:** flat and stadium events are created with the right seats, ids and map shapes; invalid input returns 400; a duplicate id returns 409; a created event can be held and paid

Frontend: `yarn build` runs the TypeScript check; `yarn lint` lints.

---

## 7. Project structure

```text
.
├── README.md
├── PROJECT_CONTEXT.md        decisions, Q&A and design notes (read this to understand "why")
├── PROJECT_TRACKER.md        the task checklist for the assignment
├── prototype/                the original clickable HTML design prototype (reference only)
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma     data model
│   │   ├── migrations/       SQL migrations (includes CHECK constraints)
│   │   ├── seed-data.ts      the demo catalog (events, tiers, sections, prices)
│   │   └── seed.ts           resets and loads the catalog
│   ├── src/
│   │   ├── index.ts          starts the server
│   │   ├── app.ts            Express app, health check, middleware wiring
│   │   ├── routes.ts         HTTP layer: validation (zod), error envelope
│   │   ├── services/         catalog.ts, holds.ts (the locking), bookings.ts, payment.ts, admin.ts (create event)
│   │   ├── sql.ts            "now" taken from the database clock
│   │   ├── config.ts         env settings
│   │   ├── errors.ts         AppError
│   │   └── types.ts          API response types (copy of the frontend contract)
│   └── tests/                vitest: concurrency, booking, http, admin
└── frontend/                 React app; layout and conventions in section 4.4
```

Layering in the backend: **routes** (HTTP only) call **services** (business rules and SQL) which use **Prisma** / raw SQL. Routes never contain business logic.

---

## 8. API reference

Base URL `http://localhost:4000/api` (or `/api` through the Vite proxy). JSON in and out. Money is **integer cents in USD** (`10000` = $100). Times are ISO-8601 UTC.

Routes marked with a user need the header `x-user-id: alice` (letters, digits, `_`, `-`).

| Method and path                                  | User | Purpose                                                                                                      |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------ |
| `GET /health`                                    | no   | Liveness and database check                                                                                  |
| `GET /events`                                    | no   | Event cards with tiers, prices and seats available/total                                                     |
| `GET /events/:eventId`                           | no   | Venue map: tiers and sections with live counts (no per-seat data)                                            |
| `GET /events/:eventId/sections/:sectionId/seats` | yes  | Seats of one section. Status is relative to the caller: `AVAILABLE`, `HELD_BY_ME`, `HELD_BY_OTHER`, `BOOKED` |
| `GET /events/:eventId/hold`                      | yes  | The caller's active hold, or 404 `HOLD_NOT_FOUND`                                                            |
| `POST /events/:eventId/hold`                     | yes  | Hold seats. Body `{ "seatIds": ["rock-vip:1"] }`. All or nothing                                             |
| `DELETE /events/:eventId/hold`                   | yes  | Release the caller's hold (204, idempotent)                                                                  |
| `POST /events/:eventId/hold/pay`                 | yes  | Pay for the hold. Body `{ "idempotencyKey": "...", "simulateFailure": false }`                               |
| `GET /bookings`, `GET /bookings/:id`             | yes  | The caller's bookings                                                                                        |
| `POST /admin/events`                             | no   | **Demo only, no auth.** Create an event with tiers, sections and seats (see 5.4). Returns 201 and the event  |

**Errors** always look like:

```json
{
  "error": {
    "code": "SEATS_UNAVAILABLE",
    "message": "A seat was just taken. Your hold was not created.",
    "details": { "unavailableSeatIds": ["rock-vip:1"] }
  }
}
```

| Status | Code                                                                          | When                                                  |
| ------ | ----------------------------------------------------------------------------- | ----------------------------------------------------- |
| 400    | `VALIDATION_ERROR`                                                            | Bad body, missing `x-user-id`, seat not in this event |
| 404    | `EVENT_NOT_FOUND`, `SECTION_NOT_FOUND`, `BOOKING_NOT_FOUND`, `HOLD_NOT_FOUND` | Not found                                             |
| 409    | `SEATS_UNAVAILABLE`                                                           | Someone else got a seat first (nothing was held)      |
| 409    | `HOLD_EXISTS`                                                                 | The caller already holds seats for this event         |
| 409    | `EVENT_EXISTS`                                                                | Admin: an event with this id already exists           |
| 410    | `HOLD_EXPIRED`                                                                | The 3 minutes ran out before payment                  |
| 402    | `PAYMENT_FAILED`                                                              | Simulated payment declined; seats were released       |

**Try it with curl:**

```bash
# Alice holds two seats
curl -X POST localhost:4000/api/events/rock/hold \
  -H 'content-type: application/json' -H 'x-user-id: alice' \
  -d '{"seatIds":["rock-vip:1","rock-fr:1"]}'

# Bob tries the same seat: 409
curl -X POST localhost:4000/api/events/rock/hold \
  -H 'content-type: application/json' -H 'x-user-id: bob' \
  -d '{"seatIds":["rock-vip:1"]}'

# Alice pays (replay with the same key returns the same booking)
curl -X POST localhost:4000/api/events/rock/hold/pay \
  -H 'content-type: application/json' -H 'x-user-id: alice' \
  -d '{"idempotencyKey":"my-first-payment"}'
```

**Create an event** (demo only, no `x-user-id` and no auth needed):

```bash
curl -X POST localhost:4000/api/admin/events \
  -H 'content-type: application/json' \
  -d '{
    "name": "Pokhara Lakeside Jam",
    "venue": "Lakeside Arena, Pokhara",
    "startsAt": "2027-03-20T13:45:00.000Z",
    "category": "CONCERT",
    "layout": "FLAT",
    "tiers": [
      { "name": "VIP", "priceCents": 8000, "seats": 20 },
      { "name": "General Admission", "priceCents": 1500, "seats": 100, "code": "GA" }
    ]
  }'
```

For `STADIUM` and `AUDITORIUM`, give each tier `sections` (`{ "name", "rows", "seatsPerRow" }`) instead of `seats`. The response is the new event in the same shape as `GET /events/:eventId`.

Seat ids are readable: event `rock`, tier `rock-vip`, FLAT section `rock-vip:ALL`, seat `rock-vip:1`; sectioned seats look like `cup-lb:LN:A1`. List them with `GET /events/:eventId` and `.../seats`.

**The server prices everything.** Requests never contain a price or total; the server reads `Tier.priceCents` and returns the total.

---

## 9. How double booking is prevented

The short version: **the seat row in Postgres is the lock.** No Redis, no queue, no separate lock table. The code is in `backend/src/services/holds.ts` (holding) and `backend/src/services/bookings.ts` (paying), and both are commented step by step.

### 9.1 See it happen (30 seconds)

```bash
cd backend
yarn demo:race      # runs against your local Postgres, uses a throwaway event, cleans up after itself
```

It fires real concurrent requests and prints what happened:

```text
Scenario 0: the NAIVE approach (read, check, then write). This is what we avoid.
  50 users clicked the same seat at the same moment.
  ✘ 50 users were told "the seat is yours"  (should be exactly 1)

Scenario 1: 50 users hit the same seat through the real API
  ✔ 1 got 201 (hold created)         expected 1
  ✔ 49 got 409 SEATS_UNAVAILABLE      expected 49
  ✔ database: the seat is held by exactly one user (race-2)

Scenario 2: 20 users want the same 4 seats, asking in opposite orders
  ✔ 1 winner, 19 conflicts, 0 other errors (a deadlock would show up here as a 500)
  ✔ database: all 4 seats belong to the same single user; nobody holds a partial group

Scenario 3: one user pays 5 times at once (double click / retry) with the same idempotency key
  ✔ 5 requests -> 1 distinct booking id
  ✔ database: 1 booking row, 2 booked seats
```

The same guarantees are asserted automatically by `yarn test` (`tests/concurrency.test.ts`, `tests/booking.test.ts`).

### 9.2 What goes wrong without it

The tempting implementation checks in application code and then writes:

```ts
const seat = await db.seat.findUnique({ where: { id } }); // 1. READ    "is it free?"
if (seat.status !== "AVAILABLE") return conflict();
await db.seat.update({ where: { id }, data: { heldBy: me } }); // 2. WRITE   "take it"
```

Two requests interleave like this and both succeed:

```text
time  Alice                            Bob
 1    READ seat -> AVAILABLE
 2                                     READ seat -> AVAILABLE      <- both saw "free"
 3    WRITE heldBy = alice
 4                                     WRITE heldBy = bob          <- overwrites Alice. Both were told "yours".
```

Scenario 0 of the demo shows exactly this: 50 users all get "the seat is yours". Locks held in Node (a `Set`, a mutex) do not fix it either, because a second API server (or a restart) has its own copy. The decision must be made **inside the database**, atomically.

### 9.3 What we do instead

A seat has `status` (`AVAILABLE`, `HELD`, `BOOKED`), `heldBy` and `holdExpiresAt`. A seat is _free_ when it is `AVAILABLE`, or `HELD` with an expiry in the past.

**Holding seats** runs in one database transaction:

```text
1. advisory lock on (user, event)        the same user cannot race against themselves
2. SELECT ... ORDER BY id FOR UPDATE     lock the requested seats, always in the same order
3. UPDATE seats SET status='HELD', heldBy=me, holdExpiresAt=now()+3min
   WHERE id IN (...) AND <seat is free>
   RETURNING id                          the check and the write are ONE statement
4. fewer rows returned than requested?   throw -> ROLLBACK -> 409 with the seats that were lost
```

The same race with this code:

```text
time  Alice                                   Bob
 1    BEGIN; SELECT ... FOR UPDATE   (gets the row lock)
 2                                            BEGIN; SELECT ... FOR UPDATE   (blocks: waits for Alice)
 3    UPDATE ... WHERE free -> 1 row
 4    COMMIT                                  (lock released, Bob continues)
 5                                            UPDATE ... WHERE free -> 0 rows (seat is HELD by Alice now)
 6                                            ROLLBACK -> 409 SEATS_UNAVAILABLE
```

Why this is safe:

- **Check and write are one statement.** There is no gap between "is it free?" and "take it" for another request to slip into.
- **Postgres queues contenders on the row.** With 1000 people clicking one seat, one wins; the others wait microseconds, then see the seat held and lose. Under the default `READ COMMITTED` isolation the waiting `UPDATE` re-reads the row after the winner commits, so it sees the new state.
- **Fixed lock order** (ids sorted) means two people grabbing overlapping seats in opposite order cannot deadlock.
- **All or nothing.** If one of five seats is gone, the whole hold rolls back and the user is told which seat was lost. Nobody ends up with half a group.
- **Lazy expiry.** An expired hold counts as free the next time anyone looks. No timer or cron job is needed for correctness.
- **The database clock decides** what "now" is (`src/sql.ts`), so several API servers with different clocks agree.

**Paying** (`bookings.ts`) goes through the same kind of atomic statement:

```sql
UPDATE "Seat" SET status = 'BOOKED'
WHERE id = ANY($ids) AND status = 'HELD' AND "heldBy" = $me AND "holdExpiresAt" > now()
RETURNING id
```

It only books seats **I still hold and whose hold has not expired**. If my 3 minutes ran out and somebody else already took the seat, this matches 0 rows and I get 410 instead of stealing it back. The booking row is written in the same transaction with a price snapshot.

### 9.4 Every race we considered

| Race                                          | What prevents the bad outcome                                                                                                                   | Proved by                                         |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| N users click the same seat                   | One conditional `UPDATE`; row lock serialises them; losers get 409                                                                              | `concurrency.test.ts` (25 users), demo scenario 1 |
| Overlapping groups, opposite order (deadlock) | `SELECT ... ORDER BY id FOR UPDATE` locks in one global order                                                                                   | `concurrency.test.ts`, demo scenario 2            |
| Part of a group is gone                       | All-or-nothing: rollback, nothing held, 409 lists the lost seats                                                                                | `concurrency.test.ts`                             |
| Same user holds twice at once                 | Advisory lock on (user, event) plus a live-hold check; the second gets `HOLD_EXISTS`                                                            | `concurrency.test.ts`                             |
| Hold expired, a second user takes the seat    | Lazy expiry: expired = free, so the second user wins cleanly                                                                                    | `booking.test.ts`                                 |
| Hold expired, the first user then pays        | Pay requires `holdExpiresAt > now()` and `heldBy = me`; matches 0 rows -> 410, nothing booked                                                   | `booking.test.ts`                                 |
| Double click or network retry on Pay          | `(userId, idempotencyKey)` is unique; replays return the first booking; advisory lock plus a unique-violation fallback cover concurrent replays | `booking.test.ts`, demo scenario 3                |
| Payment fails                                 | Seats are released in the same request, no booking is written                                                                                   | `booking.test.ts`                                 |
| A bug in future code                          | Database safety nets below                                                                                                                      | `booking.test.ts`                                 |

### 9.5 Safety nets in the database

So a future bug fails loudly instead of overselling:

- `BookingSeat.seatId` is `UNIQUE`: a seat can be in at most one booking, whatever the application does.
- A `CHECK` constraint on `Seat` forbids impossible states (a `HELD` seat without holder and expiry, an `AVAILABLE` seat with a holder).
- Prices and totals are `CHECK >= 0`.

### 9.6 What this does not cover (and what we would add)

- Postgres is the only gatekeeper, so a blockbuster on-sale concentrates all its writes on a few rows of one primary. For that case put Redis (`SET seat:{id} user NX EX 180`) in front to reject losers without touching the database, and a waiting room to throttle entry. See [section 12](#12-scaling-discussion). Postgres and its constraints would stay the source of truth.
- The payment provider is simulated; a real one needs its own idempotency key and an authorise-then-capture flow (see [limitations](#11-design-decisions-and-trade-offs)).

---

## 10. Data model

```text
Event ──< Tier ──< Section ──< Seat >── BookingSeat >── Booking
  │                              │
  └──────────────< Seat (event and tier copied onto Seat on purpose)
```

| Table                    | Notes                                                                                                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Event`                  | `category` (CONCERT/SPORTS/THEATRE) and `layout` (FLAT/AUDITORIUM/STADIUM)                                                                                       |
| `Tier`                   | Owns the **price** (`priceCents`) and `sortOrder` (0 = best seats)                                                                                               |
| `Section`                | A block of seats on the map: code, name, rows, seatsPerRow, and `shape` (JSON angles and radii for drawing). A FLAT tier has one implicit section `<tierId>:ALL` |
| `Seat`                   | The lock (`status`, `heldBy`, `holdExpiresAt`) plus row and number. `eventId` and `tierId` are copied from the section so hot queries touch one table            |
| `Booking`, `BookingSeat` | A purchase and its seats, with the price at purchase time                                                                                                        |

There is no `Hold` table: a hold is just "my live `HELD` seats for this event".

---

## 11. Design decisions and trade-offs

| Decision                                                        | Why                                                                          | Cost / alternative                                                                                         |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Postgres row locks, no Redis                                    | Simplest correct thing; one source of truth; fewer moving parts to run       | Hot events concentrate writes on Postgres. At scale, add Redis in front (see section 12)                   |
| Hold the seats first, pay second                                | Users never pay for a seat they might lose; matches how real ticketing works | Needs expiry handling (done lazily)                                                                        |
| Lazy expiry instead of a cron job                               | Correct without any background process, nothing to monitor                   | Expired `HELD` rows stay in the table until someone looks or re-holds them (harmless)                      |
| All-or-nothing holds                                            | Nobody ends up with half a group of seats                                    | A big group can fail because of one seat; the UI tells them which                                          |
| Server-side pricing                                             | A client can never choose its own price                                      | Slightly more server code                                                                                  |
| Caller-relative seat status                                     | Other users' ids never reach the browser                                     | Seat responses cannot be shared between users by a CDN                                                     |
| Polling (events 15 s, map 5 s, seats 4 s) instead of websockets | Simple, works behind any proxy, easy to cache                                | Up to a few seconds of staleness. A conflict is always caught at hold time, so correctness is not affected |
| Overview returns counts, seats load per section                 | A stadium with 80k seats never ships in one response                         | One extra request when opening a section                                                                   |
| Mock identity via `x-user-id`                                   | The assignment says no auth                                                  | Trivially spoofable, never use as is in production                                                         |
| Idempotency key per checkout                                    | Double clicks and retries cannot double book or double charge                | Client must generate the key                                                                               |
| Frontend and backend are separate packages, types are copied    | Each can be installed and run on its own                                     | Two files (`types.ts`, the seed catalog vs mock fixtures) must be kept in sync                             |

**Known limitations**

- The payment is simulated. A real provider would authorise first and capture after the seats are booked, so a payment taken just before a hold expires could be voided automatically.
- Two concurrent pay requests with the _same_ key could both run the (fake) payment before the booking is de-duplicated. A real provider call needs its own idempotency key.
- The checkout countdown uses the server time from the `Date` response header (about 1 second accuracy).
- The seat list of a section is refreshed by polling, so a seat taken by someone else may show as free for up to 4 seconds. The hold request is what decides.

---

## 12. Scaling discussion

The app is deliberately small, but here is how it would grow. None of this is built; it is the plan.

### 12.1 Global users

- Prices are stored once, in USD cents, and shown in USD everywhere. The API is stateless and does not depend on where the user is.
- All timestamps are stored and returned in UTC; the browser formats them for the viewer's locale and time zone.
- Serve the frontend from a **CDN** (static files, cached at the edge). Put the API behind a global load balancer with latency-based routing to the nearest region.
- Writes (holds, payments) must reach **one primary database per event** to keep one seat = one lock. Reads (event list, venue map counts) can come from regional read replicas or edge caches.

### 12.2 99.99% availability (about 52 minutes of downtime a year)

- Run the API as several **stateless instances in at least 2-3 availability zones** behind a load balancer with health checks (`/api/health` already checks the database).
- Postgres with **synchronous standby in another zone and automatic failover**; point-in-time backups; a tested restore.
- **Graceful degradation:** if replicas or caches are down, fall back to the primary; if payment is slow, queue and retry off the request path; the browse pages keep working from cache even if booking is degraded.
- Timeouts, retries with backoff and circuit breakers between services; zero-downtime deploys (rolling, with backward-compatible migrations); alerting on error rate and latency.
- A second region in warm standby for regional disasters, with a rehearsed failover.

### 12.3 1M daily users, 50k concurrent

- **Most traffic is reading, not buying.** Cache `GET /events` and the venue counts (1-2 seconds in a shared cache such as Redis or the CDN). One cache entry then serves thousands of pollers; replace polling with server-sent events or websockets for the seat map.
- **Absorb the stampede in Redis.** Before touching Postgres, try `SET seat:{id} {user} NX EX 180`. Only the winner proceeds to the database write; losers get an instant 409. Postgres stays the source of truth and the unique and CHECK constraints still protect it.
- **Virtual waiting room** for very hot on-sales: admit users in batches with a signed token so the booking path sees a bounded load.
- **Horizontal scale and pooling:** more API instances, PgBouncer in front of Postgres, read replicas for counts and history.
- **Rate limiting** per user and IP to stop bots grabbing seats; CAPTCHA on hot events.
- **Partitioning:** `Seat` rows can be partitioned or sharded by `eventId`, so one blockbuster event does not slow the others. All seats of one event live on one shard, which keeps multi-seat holds single-shard transactions.
- **Capacity back-of-envelope:** 50k concurrent users clicking occasionally is a few thousand writes per second at the very peak, mostly on a handful of rows. Row-level locking on short transactions handles that on a well-sized primary; the cache and waiting room make sure it never sees the raw 50k.

### 12.4 Booking p95 under 500 ms

- The hold and pay paths are a few indexed statements in **short transactions** (no network calls while holding row locks; the payment call happens outside the seat transaction).
- Indexes exist for the hot lookups: `Seat(sectionId, status)`, `Seat(eventId, heldBy)`, unique ids on seats and bookings.
- **Connection pooling** and keeping the app and database in the same region.
- **Payment off the critical path:** hold first (fast), then pay; in a real system, confirm the booking asynchronously via a webhook while the user sees "processing".
- Measure with p50/p95/p99 dashboards and load tests (k6) before and after each change; cap request payloads (already limited to 200 seats per hold).

---

## 13. Troubleshooting

| Symptom                                                                       | Fix                                                                                                                                   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `createdb: command not found`                                                 | Add Postgres to your PATH (Homebrew: `export PATH="/opt/homebrew/opt/postgresql@17/bin:$PATH"`) or use the Docker command in 3.1      |
| `Can't reach database server at localhost:5432`                               | Postgres is not running. `brew services start postgresql@17`, or start your Docker container                                          |
| `password authentication failed` / `database "ticket_booking" does not exist` | Fix `DATABASE_URL` in `backend/.env` (user, password, db name), and run `createdb ticket_booking`                                     |
| `@prisma/client did not initialize yet`                                       | Run `yarn db:generate` in `backend/`                                                                                                  |
| Frontend shows "Cannot reach the server"                                      | The backend is not running on port 4000. Start `yarn dev` in `backend/`, check `curl localhost:4000/api/health`                       |
| Port 4000 or 5173 already in use                                              | Change `PORT` in `backend/.env` (and the proxy target in `frontend/vite.config.ts`), or stop the other process                        |
| Events show but every seat is taken                                           | Normal: only 3 seats per tier are free by design. Run `yarn db:seed` to reset, or `SEED_FREE_SEATS_PER_TIER=10 yarn db:seed` for more |
| You want a clean slate                                                        | `cd backend && yarn db:seed` (wipes and recreates events, seats and bookings)                                                         |
| Tests fail with a connection error                                            | They need the same Postgres as the app. Check `backend/.env`                                                                          |
| Want to see the UI without a backend                                          | `echo 'VITE_API_MODE=mock' > frontend/.env`, restart `yarn dev`                                                                       |

---

## 14. Command cheat sheet

```bash
# one-time setup
createdb ticket_booking
cd backend  && cp .env.example .env && yarn install && yarn prisma migrate deploy && yarn db:seed
cd frontend && yarn install

# every day
cd backend  && yarn dev        # http://localhost:4000
cd frontend && yarn dev        # http://localhost:5173

# checks
cd backend  && yarn typecheck && yarn test && yarn demo:race
cd frontend && yarn build && yarn lint

# reset demo data
cd backend  && yarn db:seed
```
