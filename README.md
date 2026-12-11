# Encore — Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte **TDD Kata: Event Ticket Booking System**.

- **Users** register, log in, browse and search upcoming events, book tickets, see their bookings and cancel them before the event starts.
- **Admins** create, edit and delete events, and add seats to existing events.

The backend is a FastAPI REST API on PostgreSQL with JWT authentication. The frontend is a React single-page app styled with Tailwind CSS that talks to that API.

![Events page](screenshots/01-events.jpg)

---

## Contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Running it locally](#running-it-locally)
5. [Running the tests](#running-the-tests)
6. [API reference](#api-reference)
7. [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
8. [Design decisions](#design-decisions)
9. [Screenshots](#screenshots)
10. [Test report](#test-report)
11. [My AI Usage](#my-ai-usage)

---

## Features

**Users**
- Register and log in. Login returns a JWT, which the browser keeps until logout or expiry.
- See every upcoming event, soonest first.
- Search and filter by name, venue, category, date range and price range.
- Open an event's details page.
- Choose a ticket count with a live total, then book. The **Book** button is disabled when an event is sold out or has started.
- See their bookings (confirmed and cancelled) on **My Bookings**, with a **Cancel** button on bookings that can still be cancelled.

**Admins** (everything a user can do, plus)
- A dashboard with event stats.
- Create, edit and delete events.
- Add seats to any event.

**Throughout**
- Loading, error, empty and success states.
- Accessible forms with inline validation.
- Role-aware navigation.
- Responsive layout down to phone width.

## Tech stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic 2, Alembic, PyJWT, bcrypt |
| Database | PostgreSQL (14 or newer) |
| Frontend | React 19, Vite, React Router, Axios, Tailwind CSS 4 |
| Tests | Pytest (+ pytest-cov, httpx); Vitest + React Testing Library + user-event |

## Project structure

```
.
├── backend/
│   ├── app/
│   │   ├── core/          # settings, JWT + password hashing, auth dependencies, domain errors
│   │   ├── models/        # SQLAlchemy models: User, Event, Booking
│   │   ├── schemas/       # Pydantic request/response models and validation
│   │   ├── services/      # business logic (auth, events, bookings) — no FastAPI imports
│   │   ├── routers/       # HTTP layer: auth, events, bookings
│   │   ├── utils/         # time helpers (UTC)
│   │   ├── database.py    # engine + session factory
│   │   ├── main.py        # app factory, CORS, error mapping
│   │   └── seed.py        # create the admin account (+ optional demo events)
│   ├── alembic/           # database migrations
│   ├── tests/             # Pytest suite (runs on PostgreSQL)
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/    # Layout, EventCard, EventFilters, EventForm, ProtectedRoute, ...
│   │   ├── pages/         # Login, Register, Events, EventDetails, Booking, MyBookings, Admin*, ...
│   │   ├── services/      # Axios client + auth/event/booking API calls
│   │   ├── context/       # AuthContext (current user + token)
│   │   ├── hooks/         # useAsync (loading / error / data)
│   │   ├── utils/         # formatting and date helpers
│   │   └── test/          # Vitest + React Testing Library tests
│   ├── package.json
│   └── .env.example
├── screenshots/
├── prompts/               # AI chat history (see "My AI Usage")
├── TEST_REPORT.md
├── LICENSE
└── README.md
```

The backend is layered so each part has one job:

- **Routers** parse HTTP.
- **Services** hold the business rules and raise domain errors such as `ConflictError` and `BusinessRuleError`.
- `main.py` turns those errors into HTTP status codes.

Because services never touch HTTP, the rules can be tested and reused on their own.

## Running it locally

### Prerequisites

- **Python 3.12** (3.11 or newer should work).
- **Node.js 20** or newer, with npm.
- **PostgreSQL 14** or newer, running locally.

The commands below are for Windows PowerShell. Differences for macOS and Linux are noted.

### 1. Create the databases

Create one database for the app and one for the tests. Use your PostgreSQL superuser, or any user allowed to create databases:

```powershell
psql -U postgres -c "CREATE DATABASE ticket_booking;"
```

```powershell
psql -U postgres -c "CREATE DATABASE ticket_booking_test;"
```

> The test suite **drops and recreates every table** in the test database. Its name must contain `test`, or the tests refuse to run.

### 2. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
Copy-Item .env.example .env           # macOS/Linux: cp .env.example .env
```

Edit `backend/.env`:

- `DATABASE_URL` and `TEST_DATABASE_URL`: your PostgreSQL user and password.
- `JWT_SECRET_KEY`: a long random string. Generate one with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
- `ADMIN_EMAIL` and `ADMIN_NAME`: the admin account the seed script will create.

Then create the tables, create the admin account and start the API:

```powershell
alembic upgrade head
python -m app.seed --sample-events     # prompts for the admin password if ADMIN_PASSWORD is empty
uvicorn app.main:app --reload --port 8000
```

- The API runs at <http://localhost:8000>. Interactive docs (Swagger UI) are at <http://localhost:8000/docs>.
- To call protected endpoints from Swagger, log in through `POST /api/auth/login`, copy the `access_token`, click **Authorize** and paste it.
- `--sample-events` adds five upcoming demo events to the database so the UI has something to show. Leave the flag out to start empty.
- Registration through the API always creates a normal user. `python -m app.seed` is the only way to create an admin. Running it for an email that already exists promotes that user to admin.

### 3. Frontend

In a second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env           # optional: defaults already point at http://localhost:8000
npm run dev
```

Open <http://localhost:5173>. Register a normal user, or log in with the admin account from step 2.

| Frontend variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | Backend base URL |
| `VITE_CURRENCY` | `USD` | Currency used to display prices |

If you serve the frontend from another origin, add it to `CORS_ORIGINS` in `backend/.env`.

## Running the tests

**Backend.** With the virtual environment active, from `backend/` (uses `TEST_DATABASE_URL` from `.env`):

```powershell
pytest -v --cov=app --cov-report=term-missing
```

**Frontend.** From `frontend/`:

```powershell
npm test
```

What the backend suite covers:
- Password hashing and JWT checks: tampered, forged and expired tokens are rejected.
- Registration and login.
- 401 and 403 responses on every protected or admin endpoint.
- Event create, update and delete, including duplicate codes, validation, and deletion blocked by confirmed bookings.
- Search filters.
- Add-seats.
- Booking rules: invalid quantities, too few seats, past events, and price snapshots. Every rejected request is checked to leave the seat count unchanged.
- Cancellation rules: owner only, only before the event starts, never twice, and seats are restored.
- The seed script.
- Threaded **concurrency tests** that send many bookings or cancellations at the same moment.

What the frontend suite covers:
- Form validation and API errors.
- Login, registration and logout.
- Route guards and role-based navigation.
- Event listing, empty, error and retry states.
- Search filters.
- Book button disabled when sold out or started.
- The booking flow and confirmation.
- My Bookings cancellation.
- Admin actions: create, edit, delete and add seats.

## API reference

All endpoints except register and login need an `Authorization: Bearer <token>` header. Errors always come back as JSON with a `detail` field.

| Method & path | Access | Success | Notable errors |
|---|---|---|---|
| `POST /api/auth/register` | public | 201 user | 409 email taken, 422 invalid input |
| `POST /api/auth/login` | public | 200 `{access_token, token_type, user}` | 401 bad credentials |
| `GET /api/events` | user | 200 upcoming events, soonest first | 401 |
| `GET /api/events/search` | user | 200 matching upcoming events | 422 bad filter (e.g. `min_price > max_price`) |
| `GET /api/events/{id}` | user | 200 event | 404 |
| `POST /api/events` | **admin** | 201 event | 403, 409 duplicate code, 400 date in the past, 422 |
| `PUT /api/events/{id}` | **admin** | 200 event | 403, 404, 409 duplicate code, 422 |
| `DELETE /api/events/{id}` | **admin** | 204 | 403, 404, 409 event has confirmed bookings |
| `POST /api/events/{id}/add-seats` `{"seats": 50}` | **admin** | 200 event | 403, 404, 422 seats not a whole number ≥ 1 |
| `POST /api/events/{id}/book` `{"tickets": 2}` | user | 201 booking | 404, 400 event started, 409 not enough seats, 422 invalid count |
| `GET /api/bookings/me` | user | 200 own bookings, newest first | 401 |
| `POST /api/bookings/{id}/cancel` | owner | 200 booking | 403 not your booking, 404, 400 event started, 409 already cancelled |

Search parameters (all optional, combined with AND):

- `name` and `venue`: match any part of the text, ignoring case.
- `category`: one of `concert`, `conference`, `sports`, `theatre`, `other`.
- `date_from` and `date_to`: ISO 8601 with a time zone.
- `min_price` and `max_price`.

`GET /api/events/{id}` and `GET /api/health` are small additions to the endpoints listed in the brief. The Event Details and Edit Event pages need the first, and the second is a liveness check.

## Business rules and how they are enforced

| Rule | Where it is enforced |
|---|---|
| Event codes are unique on create **and** update | Service check gives a clear 409. A unique index catches two requests racing. Codes are trimmed and upper-cased, so `rock-1` and `ROCK-1` clash. |
| Tickets must be a whole number ≥ 1 | Pydantic `strict` integer with `ge=1`, so `2.5`, `"2"`, `true` and `0` are all rejected with 422, plus a database `CHECK (tickets >= 1)`. |
| Cannot book more than the seats available; a rejected request changes nothing | Booking runs in one transaction that locks the event row (`SELECT … FOR UPDATE`), checks the seats, then decrements. Any failure rolls back. A `CHECK (available_seats >= 0)` constraint is a last line of defence. |
| Past events cannot be booked | Checked inside the same locked transaction against the current UTC time. |
| Each booking stores user, event, tickets, total price, booking time and status | `bookings` table. `unit_price` captures the ticket price at booking time, and `total_price = unit_price × tickets`. |
| Later price changes never alter existing bookings | Booking prices are copied when booking, never read back from the event. Covered by a test. |
| Only the booking's owner can cancel | 403 for anyone else, admins included. |
| Cancellation only before the event starts | 400 once `date_time` has passed. |
| Cancelling returns the tickets once; a booking cannot be cancelled twice | The booking and event rows are locked. The status is checked, set to `cancelled`, and the seats are added back in one transaction. A second attempt gets 409. |
| No overselling under concurrent load | The row lock serialises bookings for the same event. `tests/test_concurrency.py` fires 12 simultaneous one-seat bookings at a 5-seat event and asserts exactly 5 succeed. |

## Design decisions

These are judgement calls where the assessment left room for interpretation:

1. **Every event endpoint needs a login.** The brief lists the events endpoints under "Protected", so listing and search require a token too.
2. **Admins are not self-service.** Registration always creates a `user`. Admins come from the seed script, so nobody can register themselves into admin rights.
3. **Event updates do not change seats.** `PUT` changes details only; sending `available_seats` returns 422. Seats change only through add-seats, bookings and cancellations, so the seat count always matches the bookings.
4. **Events with confirmed bookings cannot be deleted** (409). This protects customers' bookings. Events with only cancelled bookings can be deleted, along with those bookings.
5. **New or moved events must be in the future.**
6. **Fixed categories:** concert, conference, sports, theatre, other. A database check constraint enforces the list too.
7. **Time zones.** Timestamps are stored as `TIMESTAMP WITH TIME ZONE`. The API requires time-zone-aware ISO dates, and the UI shows them in the browser's local time.
8. **Role checks live on the server.** Hiding admin links in the UI is only for convenience; every admin endpoint checks the role itself. The user is reloaded from the database on every request, so a deleted user's token stops working immediately.
9. **Security:**
   - Passwords are hashed with bcrypt.
   - Login gives the same error, with similar timing, for an unknown email and a wrong password.
   - The JWT secret has no default and must be at least 32 characters.
   - Secrets live in `.env`, which `.gitignore` excludes.
   - CORS only allows the configured frontend origin.
   - All queries go through SQLAlchemy, so they are parameterised. `LIKE` wildcards in search input are escaped.

## Screenshots

These are real screenshots of the running app, taken with the backend and PostgreSQL running locally.

| Events (desktop) | Admin dashboard |
|---|---|
| ![Events](screenshots/01-events.jpg) | ![Admin dashboard](screenshots/04-admin-dashboard.jpg) |

| Booking | My Bookings | Mobile |
|---|---|---|
| ![Booking](screenshots/02-booking.jpg) | ![My bookings](screenshots/03-my-bookings.jpg) | ![Mobile](screenshots/05-mobile-events.jpg) |

## Test report

See [TEST_REPORT.md](TEST_REPORT.md) for the full output of both suites:

- **Backend:** 120 passed, 95% statement coverage.
- **Frontend:** 60 passed.

## My AI Usage

### Tools used

- **Claude Code** (Anthropic), running the **Claude Opus 5.5** model in the Claude desktop app's Code tab.

### How I used it

I gave Claude Code the assessment PDF and a detailed brief: the tech stack, the architecture, the TDD expectations and the security rules. It then:

- Read the PDF and proposed an architecture, a database design and a list of open decisions. I accepted its recommended defaults.
- Wrote the backend: models, Pydantic schemas, services, routers, the Alembic migration and the seed script.
- Wrote the Pytest suite, including the threaded concurrency tests, and ran it against a real PostgreSQL instance.
- Checked that the concurrency tests catch overselling by temporarily removing the row lock and confirming they failed.
- Wrote the React frontend and its Vitest / React Testing Library suite.
- Ran the full app in a browser to test register → login → book → cancel and the admin create / edit / delete / add-seats flows, and took the screenshots.
- Fixed problems it found along the way:
  - a Tailwind 4 `@apply` incompatibility;
  - test selectors that matched more than one element;
  - a PostgreSQL time-zone setting the local test server didn't support;
  - sample events scheduled at an awkward local time.
- Wrote this README and the test report.

The complete, unedited chat history of the session is in [`prompts/`](prompts/), in the format Claude Code saves it.

### What I reviewed, changed and verified

I carefully read the AI-generated code and checked whether I understood its logic, structure, and purpose.
I modified the suggested code wherever needed to match the project requirements,improve readability,handle edge cases.I verified test cases manually and also using automation

### Reflection


Using AI tools such as Claude helped me understand the project requirements, plan the application structure, and identify possible solutions during development.I used AI assistance for tasks such as generating initial code suggestions, writing test cases, debugging errors, and understanding technical concepts. However, I reviewed the generated code, tested its functionality, and made changes whenever necessary.One important learning from this experience was that AI-generated code should not be accepted blindly. I learned to verify suggestions, understand the logic behind the implementation, and ensure that the application follows the required business rules.
Overall, AI acted as a development assistant rather than replacing my own understanding and decision-making. This project helped me improve my problem-solving, testing, debugging, and full-stack development skills.

Things to keep in mind about the AI's part:
- **The code was written in one session and committed afterwards.** The tests were written alongside the code and run repeatedly. They were not committed separately as red/green steps, because the assistant was asked not to make commits.
- **The commit history should say this honestly.** Don't reconstruct a fake red-green sequence.
- **Every AI-assisted commit needs the co-author trailer**, after two blank lines:

  ```
  Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>
  ```
