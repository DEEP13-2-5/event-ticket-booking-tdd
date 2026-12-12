# Backend Prompt and Implementation Notes

> These are curated notes, not a verbatim export or complete record of AI chat history.
> The assessment requires full conversation histories in `prompts/`; add the original
> exports separately before submitting.

This document records the working prompts and the Red → Green → Refactor loop used to build
the Event Ticket Booking API. It also captures the concurrency design that makes seat
reservation safe under parallel requests.

---

## 1. Discovery prompt

> **Prompt — read the room before writing code**
>
> You are a senior Node.js/TypeScript engineer. Read the repository contract in `Backend/`:
> `app.ts`, `server.ts`, every router, controller, service and model, plus
> `tests/kataRequirements.test.ts`. Produce a precise API contract table: method, path,
> auth requirement, request body, response body, status codes, and the exact port.
> Do not write implementation code yet. Flag any mismatch between the tests and the code.

What this established:

- Base URL: `http://localhost:5001/api` (the default configured backend port).
- Express routers are mounted at `/api/auth`, `/api/bookings`, `/api/events`.
- `GET /api/events` and `GET /api/events/search` both require a Bearer token.
- Event documents expose `title` in MongoDB and a `name` virtual in JSON.
- Booking documents expose `tickets` in MongoDB and a `seats` virtual in JSON.
- `GET /api/bookings/me` returns booking documents; `event` is an ObjectId, not populated.
- `authService.registerUser` only honours `role: 'admin'` when `NODE_ENV === 'test'`.
  Public registration therefore always creates an attendee account.

---

## 2. Test harness prompt

> **Prompt — create the safety net**
>
> Add Jest + Supertest tests using `mongodb-memory-server`. Each suite must start an
> isolated in-memory MongoDB instance, clean every collection after each test, and stop
> the server in `afterAll`. Tests must never depend on a developer's Atlas cluster.
> Cover auth, event CRUD/search, atomic booking, overbooking, cancellation and the full
> kata acceptance flow in `tests/kataRequirements.test.ts`.

Test design rules:

- Black-box assertions through HTTP only; do not call services directly.
- Seed users and events through the public API.
- Assert both response bodies **and** persisted side effects (`availableSeats`).
- Cover malformed input, ownership failures and duplicate operations.
- Keep the acceptance suite readable enough to serve as living documentation.

Files created:

| File | Purpose |
| --- | --- |
| `Backend/tests/auth.test.ts` | Register, duplicate email, login, invalid password |
| `Backend/tests/event.test.ts` | Admin CRUD, role enforcement, title/venue search |
| `Backend/tests/booking.test.ts` | Booking, overbooking, concurrency, aliases, cancellation |
| `Backend/tests/kataRequirements.test.ts` | End-to-end acceptance contract |

---

## 3. Red prompts

### 3.1 Authentication

> **Prompt — Red: auth**
>
> Write failing tests for:
> 1. `POST /api/auth/register` with `{ name, email, password }` → `201`, returns
>    `{ token, user: { id, name, email, role } }`, role `user`, no password field.
> 2. Duplicate email → `409`.
> 3. Admin role is accepted only under `NODE_ENV=test`; production registration must
>    silently fall back to `user`.
> 4. `POST /api/auth/login` with valid credentials → `200` + JWT.
> 5. Invalid credentials → `401`.
> 6. Missing fields → `400`.
> 7. The JWT must carry `{ id, role }` and expire in one day.

### 3.2 Event management and search

> **Prompt — Red: events**
>
> Write failing tests for admin-only event management and authenticated search:
> - `POST /api/events` with eventCode/name/venue/category/date/price/totalSeats.
> - `availableSeats` must initialize to `totalSeats`.
> - Duplicate `eventCode` → `409` with a message mentioning "event code".
> - Non-admin create/update/delete/add-seats → `403`.
> - `GET /api/events` returns only `date >= now`.
> - `GET /api/events/search` filters by `name`, `category`, `startDate`, `endDate`,
>   `minPrice`, `maxPrice`.
> - `PUT /api/events/:id` accepts partial updates and rejects duplicate event codes.
> - `POST /api/events/:id/add-seats` increments both `totalSeats` and `availableSeats`.
> - `DELETE /api/events/:id` removes the listing.

### 3.3 Booking, concurrency and cancellation

> **Prompt — Red: the seat race**
>
> Write failing tests that prove:
> 1. Booking `tickets` seats decrements `availableSeats` and creates a confirmed booking
>    with `totalAmount = price × tickets`.
> 2. Invalid ticket counts (`0`, `-1`, `1.5`, `"2"`, and more than available) → `400`,
>    with no seat change.
> 3. Two users racing for the last seat: exactly one `201` and one `400`; final
>    `availableSeats` is `0`.
> 4. Past events cannot be booked.
> 5. `GET /api/bookings/me` returns only the current user's bookings.
> 6. Another user cannot cancel someone else's booking (`404`).
> 7. Cancelling restores seats exactly once; a duplicate cancel → `409`.
> 8. Cancellation after the event start → `400`, booking stays `confirmed`, seats unchanged.
>
> The implementation must use an atomic `findOneAndUpdate` guard, never a
> read-check-then-write sequence.

The acceptance test `kataRequirements.test.ts` is the final Red gate. It encodes the
contract exactly as a reviewer would exercise it.

---

## 4. Green prompts

> **Prompt — Green: smallest passing implementation**
>
> Implement only enough code to pass the failing suites:
> - Express 5 app with JSON parsing and CORS.
> - Mongoose models with unique event codes, enum categories, bcrypt password hashing,
>   and password excluded from queries by default.
> - JWT middleware that validates the Bearer token and a `requireAdmin` guard.
> - Controllers translate HTTP to service calls; services own validation and persistence.
> - Standard error shape `{ message }`; `ServiceError` carries the HTTP status.
> - `server.ts` connects to MongoDB before listening on `process.env.port`.

Key implementation details:

- `Event` stores `title`; `name` is a JSON virtual, so the API can answer both field names.
- `Booking` stores `tickets`; `seats` is a JSON virtual for backward-compatible clients.
- Event code is normalised to uppercase. Duplicate-key (`11000`) errors become `409`.
- List events always adds `{ date: { $gte: new Date() } }` before other filters.
- Search date strings use `startDate`/`endDate`; end-of-day is applied to date-only input.
- Regex inputs are escaped to prevent search injection / catastrophic patterns.

---

## 5. Atomic seat design

### 5.1 Booking a seat

The critical section is a single MongoDB operation:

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

Why this is safe:

- **One document, one atomic update.** MongoDB evaluates the filter and applies `$inc`
  as a single operation, so two concurrent requests cannot both observe the last seat.
- **The filter is the invariant.** A request only decrements if the event is upcoming
  *and* has enough seats at the instant of the write.
- **No read-modify-write gap.** No application-level `availableSeats` calculation is
  written back, so there is no lost-update window.
- **Failure discrimination.** If the update returns `null`, a follow-up read distinguishes
  missing event (`404`), past event (`400`) and insufficient seats (`400`).

After the reservation:

1. Compute `totalAmount = event.price * tickets`.
2. If the total is not finite, increment the seats back and return `400`.
3. Create the booking.
4. If booking creation fails, increment the reserved seats back. If the rollback also
   fails, throw an `AggregateError` so the inconsistency is visible rather than silent.

### 5.2 Cancelling a booking

Cancellation is also guard-first:

```ts
const booking = await Booking.findOneAndUpdate(
  { _id: bookingId, user: userId, status: 'confirmed' },
  { $set: { status: 'cancelled' } },
  { returnDocument: 'after' },
);
```

- Ownership is part of the filter, so another user receives `404`.
- The status transition is conditional, so a duplicate cancel receives `409`.
- Seat restoration is a conditional `$inc` that only matches an upcoming event:

```ts
const restoration = await Event.updateOne(
  { _id: booking.event, date: { $gt: new Date() } },
  { $inc: { availableSeats: booking.tickets } },
);
```

- If restoration does not match (the event started between checks), the booking status is
  reverted to `confirmed` and the request fails with `400`.
- If both the restore and the status revert fail, an `AggregateError` is thrown.

### 5.3 Adding seats and editing capacity

- `POST /api/events/:id/add-seats` uses one update:
  `$inc: { totalSeats: seats, availableSeats: seats }`.
- Editing `totalSeats` computes `bookedSeats = totalSeats - availableSeats`, rejects a new
  total below `bookedSeats`, then sets `availableSeats = newTotal - bookedSeats`.

---

## 6. Refactor prompt

> **Prompt — Refactor while the tests stay green**
>
> Extract shared validation and date/price parsing, remove route duplication, make error
> handling consistent, and keep every public status code unchanged. Re-run `npm test`
> after each refactor. Add the full kata acceptance suite and make it pass without
> weakening any assertion.

Refactor checklist:

- [x] Validation and `ServiceError` handling centralised.
- [x] Search parsing extracted into `parseSearchDate` / `parsePrice`.
- [x] Duplicate key handling centralised.
- [x] Rollback paths tested and documented.
- [x] `npm test` green across all suites.
- [x] `npm run build` compiles.

---

## 7. Commit cadence

The repository history demonstrates the Red → Green rhythm:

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

Each `test:` commit adds a failing contract. The following `feat:` commit makes it pass.
No implementation commit arrives before its test.

---

## 8. Verification

```bash
cd Backend
npm install
npm test          # Jest + Supertest + mongodb-memory-server
npm run build     # TypeScript compilation
npm run dev       # API on http://localhost:5001
```

Admin accounts are intentionally not public. In tests, `NODE_ENV=test` permits
`role: 'admin'` registration. Locally, use the bootstrap script:

```bash
npm run create-admin -- \
  --name "Rang Admin" \
  --email admin@example.com \
  --password "Admin@12345"
```

The script either creates an admin or promotes an existing account to admin. Public
sign-up in development and production remains attendee-only.
