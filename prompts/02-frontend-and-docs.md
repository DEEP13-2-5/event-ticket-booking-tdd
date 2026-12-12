# Frontend Prompt and Implementation Notes

> These are curated notes, not a verbatim export or complete record of AI chat history.
> The assessment requires full conversation histories in `prompts/`; add the original
> exports separately before submitting.

This document records the prompts, scaffolding decisions and API wiring used to build the
Rang frontend. It is written so another engineer can reproduce the result from an empty
`Frontend/` directory.

---

## 1. Contract inspection prompt

> **Prompt — match the backend exactly**
>
> Inspect `Backend/app.ts`, `router/`, `controllers/`, `models/` and
> `tests/kataRequirements.test.ts`. Confirm every route, request body, response field and
> the API port. Build the UI only against this contract. Do not invent fields. Note that
> `Backend/services/authService.ts` only permits `role: 'admin'` registration when
> `NODE_ENV === 'test'`; public registration must therefore be a clean attendee flow,
> while admin login and admin controls must work whenever an admin JWT is present.

Confirmed contract:

- API base: `/api` in the browser, proxied to `http://localhost:5001`.
- Auth: `POST /auth/register`, `POST /auth/login` → `{ token, user }`.
- Events: `GET /events`, `GET /events/search`, `GET /events/:id`,
  `POST /events`, `PUT /events/:id`, `DELETE /events/:id`,
  `POST /events/:id/book`, `POST /events/:id/add-seats`.
- Bookings: `GET /bookings/me`, `POST /bookings/:id/cancel`.
- Event fields: `_id`, `eventCode`, `name` (virtual)/`title`, `category`, `venue`,
  `date`, `price`, `totalSeats`, `availableSeats`.
- Booking fields: `_id`, `event`, `tickets`, `totalAmount`, `status`, `bookedAt`,
  `createdAt`.
- All event and booking routes require `Authorization: Bearer <token>`.

---

## 2. Scaffolding prompt

> **Prompt — scaffold React + Vite + TypeScript + Tailwind**
>
> Create `Frontend/` from scratch with React 18, Vite 6, TypeScript (strict), Tailwind CSS
> 3, React Router 6 and Lucide icons. Pin dependencies, add `.env.example` with
> `VITE_API_URL=/api` and `VITE_BACKEND_URL=http://localhost:5001`, configure Vite on port 5173, and
> make `npm run build` run the TypeScript check before the production bundle.

Commands used (from the repository root):

```bash
mkdir -p Frontend/src
cd Frontend

npm install react react-dom react-router-dom lucide-react
npm install -D vite @vitejs/plugin-react typescript @types/react @types/react-dom \
  tailwindcss postcss autoprefixer
```

Environment files:

```dotenv
# Frontend/.env.example
VITE_API_URL=/api
VITE_BACKEND_URL=http://localhost:5001
```

Create the ignored local `Frontend/.env` from `.env.example`; do not commit `.env` files.

Project configuration:

| File | Decision |
| --- | --- |
| `vite.config.ts` | React plugin, dev port `5173`, `strictPort: true` |
| `tsconfig.json` | strict, bundler resolution, `noEmit`, DOM + ES2022 libs |
| `tailwind.config.js` | custom ink/cream/ember palette, Fraunces + Manrope + IBM Plex Mono |
| `postcss.config.js` | Tailwind + Autoprefixer |
| `package.json` | `build`: `tsc --noEmit && vite build` |

---

## 3. Design prompt

> **Prompt — build a designed product, not a generic dashboard**
>
> Art direction: an independent culture magazine meets a box office. Warm paper
> (`#f5efe3`), near-black ink (`#14120f`), vermilion (`#f2532b`) and saffron (`#f4b942`).
> Use Fraunces for oversized editorial headlines, Manrope for UI, IBM Plex Mono for
> labels. Build reusable CSS poster treatments per category instead of stock photos.
> Include generous rounded cards, hairline borders, ticket perforations, seat meters and
> subtle paper grain. Every page must be responsive and keyboard accessible.
> Avoid generic SaaS gradients, floating badge soup and filler copy.

Design system implemented:

- **Colour tokens** — ink, ink-soft, cream, paper, ember, saffron, sage, clay.
- **Type** — `font-display` Fraunces, `font-sans` Manrope, `font-mono` IBM Plex Mono.
- **Components** — `.btn`, `.btn-primary`, `.btn-accent`, `.btn-ghost`, `.btn-light`,
  `.field`, `.field-label`, `.surface`, `.chip`, `.eyebrow`, `.grain`, `.poster-*`.
- **Poster art** — five CSS gradients (`concert`, `conference`, `sports`, `theatre`,
  `other`) with grid/ring overlays and an oversized initial.
- **Motion** — rise-in cards, marquee strip, toast entrance, reduced-motion fallback.

---

## 4. Auth prompt

> **Prompt — auth and session**
>
> Build Login and Register views. Store the JWT under `token` and the user object under
> `user` in `localStorage`, preserving exactly `id`, `name`, `email` and `role`. Add a
> validated auth context, an `auth:expired` event for 401 responses, route guards, and a
> navbar that shows the user, role and Logout button. Registration sends only
> `{ name, email, password }` — never a role. Explain in the UI that admin access is
> provisioned separately.

Implementation:

- `src/context/AuthContext.tsx` — reads/writes the two storage keys, validates the stored
  user shape, syncs across tabs and clears the session on `rang:auth-expired`.
- `src/lib/api.ts` — central `fetch` wrapper; 401 responses on protected routes dispatch
  the expiry event, so stale tokens cannot leave the UI in a logged-in shell.
- `src/components/ProtectedRoute.tsx` — `RequireAuth` redirects to `/login` with the
  intended path; `RequireAdmin` renders a designed 403 screen for non-admin users.
- `src/pages/LoginPage.tsx` / `RegisterPage.tsx` — split-screen editorial auth layout,
  password visibility control, validation, inline API errors and toasts.
- Admin sign-in uses the same form. Public registration remains attendee-only, matching
  `authService.ts`.

---

## 5. Events and search prompt

> **Prompt — discover and search**
>
> Build the event discovery page with a full-width editorial hero, live view stats and a
> search panel. Wire `GET /api/events` for upcoming events and
> `GET /api/events/search` for name, venue, category, startDate, endDate, minPrice and
> maxPrice.
> Quick category pills are shortcuts into the same search. Each card must show eventCode,
> name, category, venue, formatted date, price in ₹ and availableSeats / totalSeats.
> Include loading skeletons, empty and error states, and reset controls.

Wiring:

```ts
api.listEvents(token)                         // GET /events
api.searchEvents(token, filters)              // GET /events/search?name=...
```

Implementation notes:

- Filters are kept in one typed `EventSearchFilters` object.
- Empty filters are omitted from the query string.
- Category pills set `category` and immediately search; "All events" falls back to the
  upcoming list.
- `AbortController` cancels stale list requests when the user searches again.
- Event cards use a local ticket quantity stepper; its ceiling is `availableSeats`.
- Successful bookings decrement the card locally and show an inline confirmation, keeping
  the current search results intact.

---

## 6. Booking prompt

> **Prompt — reserve seats**
>
> Wire `POST /api/events/:id/book` with body `{ tickets }`, where `tickets` is a JSON
> number. Show a clear success message with the total amount and a clear error message for
> past events, sold-out events and insufficient seats. Disable booking when
> `availableSeats` is zero. Refresh the event's remaining seats after success.

Implementation:

- Quantity stepper clamps to `1..availableSeats`; integer values only.
- The API wrapper sends `tickets` as a number, not a string, because the service rejects
  string ticket counts.
- Success feedback uses the booking response's `totalAmount`.
- Errors use the backend's `{ message }`, for example
  `Requested tickets exceed available seats`.
- `isBooking` locks the stepper and button while the request is in flight.

---

## 7. My Bookings prompt

> **Prompt — keep every ticket in one place**
>
> Build `GET /api/bookings/me` with status filters (all / confirmed / cancelled), summary
> stats and ticket-style cards. Show event information, ticket count, total amount and a
> `confirmed`/`cancelled` badge. Only show "Cancel Booking" for confirmed bookings whose
> event is still in the future. Confirm the action, call
> `POST /api/bookings/:id/cancel`, then refresh.

Implementation:

- The bookings list returns `event` as an ObjectId, so the page hydrates event details
  with `GET /api/events/:id` in parallel (`Promise.allSettled`). Deleted events fall back
  to a graceful "Event no longer listed" state.
- Cancellation is guarded by `isUpcoming(event.date)` and `status === 'confirmed'`.
- A custom dialog explains the seat release before the destructive request.
- After cancellation the page reloads both bookings and event availability.
- Stats show confirmed bookings, seats held and active spend in ₹.

---

## 8. Admin prompt

> **Prompt — control room**
>
> Render the event manager only when `user.role === 'admin'`. Provide:
> Create Event (`POST /api/events` with eventCode, name, description, venue, category, date,
> price, totalSeats), Edit Event (`PUT /api/events/:id`), Delete Event
> (`DELETE /api/events/:id`) with confirmation, and Add Seats
> (`POST /api/events/:id/add-seats` with `{ seats }`). Show live capacity stats and
> refresh the list after every mutation. Handle duplicate event codes, invalid capacity and
> admin-only 403 errors cleanly.

Implementation:

- `RequireAdmin` prevents direct URL access for attendees.
- A sticky form switches between create and edit modes; the date is converted from
  `datetime-local` to ISO before sending.
- Editing total seats is explained as "preserve already-booked seats"; the backend
  enforces the lower bound.
- Add Seats uses a modal with a live preview of new total/available capacity.
- Delete uses a confirmation dialog and warns that existing bookings are not auto-cancelled.
- Every mutation reloads the programme and emits a toast.

Admin account bootstrap (because public registration cannot create admins):

```bash
cd Backend
npm run create-admin -- \
  --name "Rang Admin" \
  --email admin@example.com \
  --password "Admin@12345"
```

---

## 9. API wrapper prompt

> **Prompt — one typed boundary**
>
> Put every HTTP call in `src/lib/api.ts`. Use `VITE_API_URL`; add the Bearer token;
> parse JSON safely; turn non-2xx responses into `ApiError` with the backend message;
> treat a network failure as a clear backend connectivity message; and
> dispatch an auth-expiry event for protected 401 responses.

Endpoints exposed by the wrapper:

| Frontend call | Backend endpoint |
| --- | --- |
| `api.register` | `POST /auth/register` |
| `api.login` | `POST /auth/login` |
| `api.listEvents` | `GET /events` |
| `api.searchEvents` | `GET /events/search` |
| `api.getEvent` | `GET /events/:id` |
| `api.createEvent` | `POST /events` |
| `api.updateEvent` | `PUT /events/:id` |
| `api.deleteEvent` | `DELETE /events/:id` |
| `api.addSeats` | `POST /events/:id/add-seats` |
| `api.bookEvent` | `POST /events/:id/book` |
| `api.myBookings` | `GET /bookings/me` |
| `api.cancelBooking` | `POST /bookings/:id/cancel` |

---

## 10. Build verification prompt

> **Prompt — prove it compiles**
>
> Run `npm install` and `npm run build` inside `Frontend/`. Fix every TypeScript and
> bundler error. Do not silence errors with `any` or by disabling strict mode. Report the
> final bundle output.

Verification performed:

```bash
cd Frontend
npm install
npm run build
```

Expected result:

```text
> tsc --noEmit && vite build
✓ built in ...
```

Manual browser checks performed:

- Landing page, login and registration.
- Public registration produces `role: "user"` and no Control room link.
- Admin login shows Control room.
- Admin create / edit / add-seats / delete flows.
- Category search and name/date/price search.
- Booking success and seat decrement.
- My Bookings hydration and cancellation confirmation.
- 404 page and empty states.
- No console errors on the main flows.

---

## 11. Documentation prompt

> **Prompt — document the craft**
>
> Write root `README.md` covering project overview, tech stack, architecture, the
> Red-Green-Refactor commit cadence, the atomic MongoDB seat decrement and rollback design,
> a complete REST API reference table, environment setup for Backend and Frontend, and
> exact commands to run tests and start both servers. Document the admin-role constraint
> and the `create-admin` bootstrap path.

Documentation deliverables:

- `README.md` — project, stack, architecture, TDD, API table, setup, run commands.
- `prompts/01-backend-tdd.md` — backend prompts and atomic design.
- `prompts/02-frontend-and-docs.md` — this file.

---

## 12. Local run checklist

```bash
# Terminal 1 — API
cd Backend
npm install
cp .env.example .env        # set mongo_uri + JWT_SECRET; keep port=5001
npm run dev                 # http://localhost:5001

# Terminal 2 — UI
cd Frontend
npm install
cp .env.example .env        # VITE_API_URL=/api, VITE_BACKEND_URL=http://localhost:5001
npm run dev                 # http://localhost:5173
```

If you change the backend `port`, update `VITE_BACKEND_URL` in `Frontend/.env` to match.
The browser continues using `/api` through the Vite development proxy.
