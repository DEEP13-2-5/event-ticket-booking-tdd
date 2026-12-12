# Rang — Event Ticket Booking

A full-stack event ticketing platform with live seat availability, JWT authentication,
search, atomic bookings and an admin control room.

The project is split into two applications:

- **`Backend/`** — Express 5 + TypeScript + MongoDB REST API.
- **`Frontend/`** — React 18 + Vite + TypeScript + Tailwind CSS client.

The API runs on **port `5001`** by default (configurable via `Backend/.env`) and the UI
runs on **port `5173`**.

---

## Project Overview

Rang lets attendees discover upcoming events, search by name, venue, category, date and price,
reserve a specific number of tickets, and cancel confirmed bookings before the event
starts. Administrators can create, edit and delete events, and increase an event's
capacity.

The product is intentionally designed like an independent culture magazine rather than a
generic dashboard: warm paper, oversized editorial typography, CSS-generated event
posters, ticket-shaped cards and a vermilion accent.

### Core capabilities

| Area | Capability |
| --- | --- |
| Authentication | Register, log in, JWT session, attendee/admin roles |
| Discovery | Upcoming events, category shortcuts, name/venue/date/price search |
| Booking | Quantity selection, live seat counts, success/error feedback |
| My Bookings | Event details, ticket count, total, status badge, cancellation |
| Admin | Create, edit (with description), delete events; add seats; capacity stats |
| Concurrency | Atomic seat decrement with rollback on booking failure |
| Tests | Jest + Supertest + isolated in-memory MongoDB |

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend runtime | Node.js, Express 5, TypeScript |
| Database | MongoDB, Mongoose |
| Auth | JWT (`jsonwebtoken`), bcrypt (`bcryptjs`) |
| Backend tests | Jest, ts-jest, Supertest, `mongodb-memory-server` |
| Frontend | React 18, TypeScript, Vite 6 |
| Routing | React Router 6 |
| Styling | Tailwind CSS 3, custom CSS poster system |
| Icons | Lucide React |
| Fonts | Fraunces, Manrope, IBM Plex Mono |

---

## Architecture & TDD Craftsmanship

### Request flow

```text
React view
  → typed API wrapper (src/lib/api.ts)
  → Express router (/api/auth, /api/events, /api/bookings)
  → authenticate / requireAdmin middleware
  → controller (HTTP concerns)
  → service (validation + business rules + persistence)
  → Mongoose model
  → MongoDB
```

### Backend layers

| Layer | Responsibility |
| --- | --- |
| `router/` | Route definitions and middleware composition |
| `middlewares/` | JWT validation and admin guard |
| `controllers/` | Parse requests, call services, map errors to `{ message }` |
| `services/` | Validation, search construction, transactions and invariants |
| `models/` | Mongoose schemas, indexes, virtuals and password hashing |

`ServiceError` carries an HTTP status from the service layer, while controllers translate
it into a consistent JSON error body. This keeps business rules independent of Express.

### Red → Green → Refactor cadence

The git history is deliberately test-first:

```text
test: add failing tests for user registration and login
feat: implement JWT user registration and login
test: add failing tests for admin event CRUD and search
feat: implement admin event CRUD and public event search
test: add failing tests for atomic bookings, concurrency race condition, and cancellation
feat: implement atomic seat booking, concurrency protection, and cancellation
test: add Event Ticket Booking kata acceptance suite
feat: complete full Event Ticket Booking kata requirements and config
```

The loop for every slice was:

1. **Red** — write a failing Supertest contract, including the negative paths.
2. **Green** — implement the smallest service/controller change that passes.
3. **Refactor** — extract shared validation and error handling while the suite stays green.
4. **Commit** — keep `test:` and `feat:` commits separate so the TDD trail is visible.

The final acceptance suite at
[`Backend/tests/kataRequirements.test.ts`](Backend/tests/kataRequirements.test.ts)
exercises the complete public contract, including the last-seat race.

### Atomic MongoDB seat decrement

Booking must never overbook. The reservation is a single conditional update:

```ts
const event = await Event.findOneAndUpdate(
  {
    _id: eventId,
    date: { $gt: new Date() },
    availableSeats: { $gte: tickets },
  },
  { $inc: { availableSeats: -tickets } },
  { returnDocument: 'after' },
);
```

- The **filter** asserts the event is upcoming and has enough seats at write time.
- The **single document update** is atomic in MongoDB, so two concurrent requests cannot
  both consume the final seat.
- If the update returns `null`, a follow-up read distinguishes:
  - missing event → `404`
  - past event → `400`
  - insufficient availability → `400`
- After reservation, the booking is created. If creation fails, the service restores the
  seats with `$inc: { availableSeats: tickets }`. If that rollback also fails, it throws an
  `AggregateError` rather than hiding the inconsistency.
- If `price × tickets` exceeds the finite number range, the seats are restored and the
  request fails with `400`.

Cancellation follows the same guard-first pattern:

1. Find the booking by `{ _id, user }`; another user's booking returns `404`.
2. Reject a booking already cancelled with `409`.
3. Reject cancellation once the event has started with `400`.
4. Flip the status with a conditional `findOneAndUpdate` (`status: 'confirmed'`).
5. Restore seats with an update guarded by `date: { $gt: now }`.
6. If restoration fails, revert the booking status; if that also fails, throw
   `AggregateError`.

Adding seats is one atomic increment:
`$inc: { totalSeats: seats, availableSeats: seats }`. Editing total capacity preserves
already-sold seats: `availableSeats = newTotalSeats - (oldTotalSeats - oldAvailableSeats)`.

### Authentication and roles

- Passwords are hashed with bcrypt and excluded from queries by default.
- JWTs contain `{ id, role }` and expire after one day.
- `authenticate` validates the Bearer token; `requireAdmin` enforces `role === 'admin'`.
- Public registration sends only `{ name, email, password }`.
- `authService` honours `role: 'admin'` **only** when `NODE_ENV === 'test'`. In every other
  environment, public registration creates an attendee. Admin accounts are provisioned
  separately with the bootstrap script described below.

---

## Repository Layout

```text
.
├── Backend/
│   ├── app.ts
│   ├── server.ts
│   ├── config/database.ts
│   ├── controllers/
│   ├── middlewares/authMiddleware.ts
│   ├── models/
│   ├── router/
│   ├── services/
│   ├── scripts/createAdmin.ts
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── Frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   └── package.json
├── prompts/
│   ├── 01-backend-tdd.md
│   └── 02-frontend-and-docs.md
└── README.md
```

---

## Complete REST API Reference

**Base URL:** `http://localhost:5001/api` (or `/api` through the Vite development proxy)

**Auth header:** `Authorization: Bearer <JWT>` on every protected route.

**Error shape:** `{ "message": "Human-readable explanation" }`

### Authentication

| Method | Endpoint | Auth | Request body | Success | Errors / notes |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | `{ name, email, password, role? }` | `201 { token, user: { id, name, email, role } }` | `400` missing fields; `409` duplicate email. `role: "admin"` is honoured only when `NODE_ENV === "test"`; otherwise the role is `user`. |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200 { token, user: { id, name, email, role } }` | `400` missing fields; `401` invalid credentials. |

### Events

All event routes require a valid JWT. The `search` route and `GET /api/events` share the
same search implementation.

| Method | Endpoint | Auth | Request / query | Success | Errors / notes |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/events` | Bearer | Optional query: `search`, `name`, `venue`, `category`, `startDate`/`dateFrom`, `endDate`/`dateTo`, `minPrice`, `maxPrice` | `200 Event[]` | Only events with `date >= now`. |
| `GET` | `/api/events/search` | Bearer | Same query parameters as above | `200 Event[]` | `400` invalid category, date or price range. |
| `GET` | `/api/events/:id` | Bearer | — | `200 Event` | `400` invalid id; `404` not found. Works for past events too. |
| `POST` | `/api/events` | Bearer + admin | `{ eventCode?, name/title, description?, venue, category, date, price, totalSeats }` | `201 Event` | `400` invalid details; `403` non-admin; `409` duplicate event code. If `eventCode` is omitted, the service generates one. |
| `PUT` | `/api/events/:id` | Bearer + admin | Any subset of the create fields | `200 Event` | `400` invalid field / below sold seats; `403`; `404`; `409` duplicate event code. |
| `PATCH` | `/api/events/:id` | Bearer + admin | Same as `PUT` | `200 Event` | Alias of the update route. |
| `DELETE` | `/api/events/:id` | Bearer + admin | — | `200 { message: "Event deleted successfully" }` | `403`; `404`. Existing bookings are not auto-cancelled. |
| `POST` | `/api/events/:id/add-seats` | Bearer + admin | `{ seats }` positive integer | `200 Event` | `400` invalid count; `403`; `404`. Increments both `totalSeats` and `availableSeats`. |
| `POST` | `/api/events/:id/book` | Bearer | `{ tickets }` positive integer | `201 Booking` | `400` invalid count / past event / insufficient seats; `401`; `404` event missing. |

**Event categories:** `concert`, `conference`, `sports`, `theatre`, `other`.

**Event response fields:**

```json
{
  "_id": "665...",
  "eventCode": "RANG-0142",
  "title": "Midnight Raag",
  "name": "Midnight Raag",
  "description": "",
  "venue": "Mehboob Studio, Mumbai",
  "category": "concert",
  "date": "2027-02-14T20:00:00.000Z",
  "price": 1200,
  "ticketPrice": 1200,
  "totalSeats": 120,
  "availableSeats": 118,
  "createdAt": "...",
  "updatedAt": "..."
}
```

`name` and `ticketPrice` are Mongoose JSON virtuals. `title` is the stored field.

### Bookings

| Method | Endpoint | Auth | Request body | Success | Errors / notes |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/bookings` | Bearer | `{ eventId, tickets }` or `{ eventId, seats }` | `201 Booking` | Alternative booking entry point; same service as `/events/:id/book`. |
| `GET` | `/api/bookings/me` | Bearer | — | `200 Booking[]` | Current user's bookings, newest first. `event` is an ObjectId. |
| `GET` | `/api/bookings/my` | Bearer | — | `200 Booking[]` | Alias of `/me`. |
| `POST` | `/api/bookings/:id/cancel` | Bearer | — | `200 Booking` with `status: "cancelled"` | `404` not found / not owned; `409` already cancelled; `400` event already started. Seats are restored atomically. |
| `PATCH` | `/api/bookings/:id/cancel` | Bearer | — | `200 Booking` | Alias of the cancel route. |

**Booking response fields:**

```json
{
  "_id": "665...",
  "user": "665...",
  "event": "665...",
  "tickets": 3,
  "seats": 3,
  "totalAmount": 3600,
  "status": "confirmed",
  "bookedAt": "2026-12-13T00:00:00.000Z",
  "createdAt": "...",
  "updatedAt": "..."
}
```

`seats` is a JSON virtual mirroring `tickets`. The frontend hydrates booking cards with
`GET /api/events/:id` because the bookings list returns `event` as an ObjectId.

### Status code summary

| Code | Meaning in this API |
| --- | --- |
| `200` | Successful read, update, cancellation or delete |
| `201` | Event or booking created |
| `400` | Validation error, invalid id, past event, insufficient seats |
| `401` | Missing, invalid or expired JWT; bad login credentials |
| `403` | Authenticated attendee attempting admin-only work |
| `404` | Event, booking, or another user's booking not found |
| `409` | Duplicate email / event code, or booking already cancelled |

---

## Environment Setup

### Backend

Copy the example file and fill in a real MongoDB URI and a long JWT secret:

```bash
cd Backend
cp .env.example .env
```

[`Backend/.env.example`](Backend/.env.example):

```dotenv
mongo_uri=mongodb://127.0.0.1:27017/event-ticket-booking
port=5001
JWT_SECRET=replace-with-a-long-random-secret
```

Notes:

- The variable names are lowercase: `mongo_uri` and `port`.
- `server.ts` reads `process.env.port`; the default `.env` value is `5001`.
- If `port` is omitted, the server falls back to `3000`, but this project is configured
  and documented for **5001**. On macOS, AirPlay Receiver may occupy port 5000; using
  5001 avoids that conflict. If you change the API port, update `VITE_BACKEND_URL` too:

  ```bash
  # Backend/.env
  port=5002
  # Frontend/.env
  VITE_BACKEND_URL=http://localhost:5002
  ```

- The frontend calls `/api`; Vite proxies it to `VITE_BACKEND_URL` during development.
- CORS is enabled by the backend for direct API access.

### Local MongoDB

Any MongoDB instance works. For a self-contained clone, `mongod` plus the bundled
script is enough — it stores data in `Backend/.mongo-data` (gitignored):

```bash
cd Backend
npm run db          # mongod on 127.0.0.1:27017
```

Then point `mongo_uri` at `mongodb://127.0.0.1:27017/rang`. To use MongoDB Atlas instead,
set `mongo_uri` to the connection string provided by Atlas and allow your client IP in
Atlas Network Access.

### Frontend

```bash
cd Frontend
cp .env.example .env
```

[`Frontend/.env.example`](Frontend/.env.example):

```dotenv
VITE_API_URL=/api
VITE_BACKEND_URL=http://localhost:5001
```

Create an ignored local `Frontend/.env` from this example. `VITE_API_URL` is the browser
API path; Vite forwards it to the backend host in `VITE_BACKEND_URL`.

### Create an admin account

Public registration intentionally cannot create admins. The bootstrap script either
creates a new admin or promotes an existing account:

```bash
cd Backend
npm run create-admin -- \
  --name "Rang Admin" \
  --email admin@example.com \
  --password "Admin@12345"
```

Then sign in with that email and password through the normal **Sign in** form. The Control
room link appears in the navbar only when the stored user has `role: "admin"`.

For reference, the backend test suite runs with `NODE_ENV=test`, which is the only
environment where `POST /api/auth/register` accepts `role: "admin"`.

---

## Running Locally

### 1. Install dependencies

```bash
cd Backend && npm install
cd ../Frontend && npm install
```

### 2. Start MongoDB

Skip this if you use Atlas.

```bash
cd Backend
npm run db
```

### 3. Start the API

```bash
cd Backend
npm run dev
```

Expected output:

```text
API listening on port 5001
```

The backend API base URL is `http://localhost:5001/api`; the Vite frontend calls `/api`
and proxies it to the backend during development.

### 4. Start the UI

In a third terminal:

```bash
cd Frontend
npm run dev
```

Open `http://localhost:5173`.

### Production-style builds

```bash
# Backend
cd Backend
npm run build
npm start

# Frontend
cd Frontend
npm run build
npm run preview
```

---

## Tests

The backend suite uses `mongodb-memory-server`, so it does **not** need the Atlas/local
database from `.env`:

```bash
cd Backend
npm test
```

This runs Jest serially (`jest --runInBand`) across:

- `tests/auth.test.ts`
- `tests/event.test.ts`
- `tests/booking.test.ts`
- `tests/kataRequirements.test.ts`

The acceptance suite covers the complete contract, including concurrent last-seat
bookings, rollback safety, past-event rules and cancellation ownership.

Frontend verification:

```bash
cd Frontend
npm run build
```

`npm run build` runs `tsc --noEmit` first, then the Vite production build.

---

### Latest verification report

| Check | Result |
| --- | --- |
| Backend Jest suites | 4 passed |
| Backend tests | 20 passed |
| Backend TypeScript build | Passed |
| Frontend TypeScript check and production build | Passed |

These are the latest local results; rerun the commands above against the submitted
checkout if you make further code changes.

---

## Screenshots

Captured from the running frontend:

![Rang event discovery landing page](docs/screenshots/homepage.png)

![Rang registration page](docs/screenshots/register-page.png)

---

## My AI Usage

I used **GitHub Copilot in VS Code** as an AI assistant while developing this assessment.
I used it to help investigate MongoDB connection/configuration errors, implement and refine
backend API behavior and tests, connect the React frontend to the API, and improve the
project documentation. I reviewed the generated changes, ran the backend test/build
commands and frontend production build, and corrected issues found during verification.

AI assistance helped me move faster through debugging and implementation, while the
assessment requirements and test results remained the basis for deciding whether the
behavior was correct. I should be able to explain the API rules, atomic booking/cancellation
logic, test cases, and the changes made with AI assistance.

**Chat-history submission note:** The files in [`prompts/`](prompts/) are curated notes
about prompts and implementation decisions; they are **not** complete, verbatim exports of
the AI conversations. The assessment asks for complete histories from every session. Add
the original exported/copied conversations to `prompts/` before submitting; do not present
the current notes as a substitute for that requirement.

---

## Manual Demo Flow

1. Start MongoDB, the backend on `5001`, and the frontend on `5173`.
2. Create an admin with `npm run create-admin`.
3. Sign in as the admin and open **Control room**.
4. Create an event with a future date.
5. Add seats to it and confirm the capacity preview.
6. Sign out and register a normal attendee.
7. Search by category or by name/date/price on **Discover**.
8. Book a quantity of tickets; watch `availableSeats` decrease.
9. Open **My bookings**, inspect the event details and cancel before the event starts.
10. Sign back in as the admin to edit or delete the listing.

The UI stores the JWT under `token` and the user object under `user` in `localStorage`.
Logout clears both keys.

---

## Documentation

- [`prompts/01-backend-tdd.md`](prompts/01-backend-tdd.md) — curated notes on backend
  prompts, Red-Green-Refactor workflow and atomic concurrency design.
- [`prompts/02-frontend-and-docs.md`](prompts/02-frontend-and-docs.md) — curated notes on
  frontend scaffolding, design system, endpoint wiring and build verification.
