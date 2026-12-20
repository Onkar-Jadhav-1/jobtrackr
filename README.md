# JobTrackr – Job Application Tracker

JobTrackr is a full-stack MERN application that helps job seekers keep their search organised. Instead of juggling spreadsheets, emails and sticky notes, users record every application in one place, move it through a hiring pipeline (Wishlist → Applied → Interview → Offer / Rejected), set follow-up reminders, and see at a glance how their search is going.

## The problem

Students and early-career developers often apply to dozens of roles at once. It is easy to forget where you applied, which recruiter to chase, or when you last heard back. Missed follow-ups mean missed opportunities. JobTrackr makes the pipeline visible and highlights what needs attention today.

## Features

- **Accounts and authentication.** Users register and log in. Passwords are hashed with bcrypt, and sessions use JWTs. Each user only ever sees their own data.
- **Application management (CRUD).** Each application stores company, role, status, location, work mode (on-site, remote or hybrid), job URL, applied date, follow-up date and notes.
- **Status pipeline with history.** Every status change is timestamped, so each application has a timeline.
- **Quick status updates.** Change the status straight from the list without opening the edit form.
- **Search, filter, sort and paginate.** Search by company, role or location, filter by status, sort four ways, and page through results. Filters live in the URL, so they survive a refresh and can be bookmarked.
- **Dashboard.** Shows totals, interview rate, a pipeline chart, follow-ups due in the next 14 days, and a warning for overdue follow-ups that links to a filtered list.
- **Validation everywhere.** Instant client-side checks, plus authoritative server-side validation with field-level error messages that the forms display inline.
- **Resilient UX.** Loading, empty and error states with retry buttons, stale-request cancellation, and automatic logout when a session expires.
- **Zero-install database option.** An embedded MongoDB server starts automatically for local development, with data persisted to disk.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Axios, Vite |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose 8 (local, Atlas, or embedded via `mongodb-memory-server`) |
| Validation | Zod (API), custom validators (forms) |
| Security | bcryptjs, jsonwebtoken, helmet, CORS, express-rate-limit |
| Testing | Vitest, Supertest, mongodb-memory-server, React Testing Library |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React pages and components] --> Ctx[AuthContext]
    UI --> API[api/*.js<br/>Axios client]
  end
  API -- "/api/* (Vite proxy in dev)" --> R[Express routes]
  subgraph Server
    R --> MW[Middleware<br/>auth · validate · rate limit]
    MW --> C[Controllers<br/>HTTP in/out]
    C --> S[Services<br/>business logic and queries]
    S --> M[Mongoose models]
    E[Central error handler]
  end
  M --> DB[(MongoDB)]
```

The backend uses a layered structure, so each file has one job:

- **Routes** declare endpoints and attach middleware.
- **Middleware** handles cross-cutting concerns. `protect` verifies the JWT and loads the user. `validate` parses the body, query and params with Zod and exposes the clean result on `req.validated`.
- **Controllers** translate HTTP into service calls and service results into JSON responses.
- **Services** contain the business rules: ownership checks, status history and stats aggregation.
- **Models** define the schema, indexes and document-level rules (for example, the follow-up date cannot be before the applied date).
- **The error handler** turns every error (validation, duplicate key, bad JSON, invalid token, unexpected) into one consistent response shape:

```json
{ "success": false, "message": "Validation failed", "details": [{ "field": "company", "message": "Company is required" }] }
```

Express 5 forwards errors thrown from async handlers to the error handler automatically, so no `try/catch` or `asyncHandler` wrappers are needed.

### Project structure

```
jobtrackr/
├── package.json              # root scripts: setup, dev, test, seed, build
├── scripts/init-env.js       # creates server/.env with a random JWT secret
├── server/
│   ├── src/
│   │   ├── app.js            # Express app factory (used by server and tests)
│   │   ├── server.js         # starts DB + HTTP server, graceful shutdown
│   │   ├── config/           # env loading, MongoDB connection
│   │   ├── middleware/       # auth, validate, rateLimit, notFound, errorHandler
│   │   ├── models/           # User, JobApplication
│   │   ├── validators/       # Zod schemas
│   │   ├── services/         # applicationService
│   │   ├── controllers/      # auth, application
│   │   └── routes/
│   ├── scripts/seed.js       # demo user + sample data
│   └── tests/                # API integration tests
└── client/
    └── src/
        ├── api/              # Axios instance + endpoint functions
        ├── context/          # AuthContext (session state)
        ├── hooks/            # useDebounce, useApplication
        ├── components/       # Layout, ApplicationForm, FormField, StatusBadge…
        ├── pages/            # Dashboard, Applications, Detail, New, Edit, Auth
        └── utils/            # constants, date formatting
```

### API reference

All `/api/applications` routes require an `Authorization: Bearer <token>` header.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account and return `{ user, token }` |
| POST | `/api/auth/login` | Log in and return `{ user, token }` |
| GET | `/api/auth/me` | Return the current user |
| GET | `/api/applications` | List applications. Query: `search`, `status`, `followUp=overdue`, `sort` (`newest`, `oldest`, `company`, `updated`), `page`, `limit` |
| GET | `/api/applications/stats` | Dashboard stats |
| POST | `/api/applications` | Create an application |
| GET | `/api/applications/:id` | Get one application, including its status history |
| PATCH | `/api/applications/:id` | Partial update (status changes are recorded in the history) |
| DELETE | `/api/applications/:id` | Delete an application (returns 204) |
| GET | `/api/health` | Health check, including database connection state |

### Data model

- **User**: `name`, `email` (unique, lowercase), `password` (bcrypt hash, never returned).
- **JobApplication**: `user` (reference to User), `company`, `role`, `status`, `location`, `workMode`, `jobUrl`, `appliedOn`, `followUpOn`, `notes`, `statusHistory[] { status, changedAt }`, and timestamps. Compound indexes on `{user, status}`, `{user, createdAt}` and `{user, followUpOn}` match the list, filter and dashboard queries.

## Setup and installation

**Prerequisites:** Node.js 20 or newer, and npm. You do not need to install MongoDB.

```bash
git clone <your-repo-url> jobtrackr
cd jobtrackr
npm run setup     # installs root, server and client dependencies and creates server/.env
```

### Database options

`server/.env` is created from `server/.env.example`:

- **Embedded (default):** `USE_EMBEDDED_DB=true`. A real MongoDB binary is downloaded on first run (about 100 MB, one time). Data is stored in `server/.mongo-data/`, so it survives restarts.
- **Your own MongoDB or Atlas:** set `USE_EMBEDDED_DB=false` and `MONGO_URI=mongodb+srv://…`.

## Running the application

```bash
npm run seed      # optional: creates demo@jobtrackr.dev / demo1234 with sample data
npm run dev       # API on http://localhost:5000, React app on http://localhost:5173
```

Open <http://localhost:5173>. Log in with the demo account, or register a new one.

> With the embedded database, run `npm run seed` while the dev server is stopped, because only one process can use the data directory at a time.

Other scripts:

```bash
npm test          # server API tests + client component tests
npm run build     # production build of the React app (client/dist)
NODE_ENV=production JWT_SECRET=<strong-secret> npm start   # Express serves the API and the built app on :5000
```

## Testing

The tests run against a throwaway in-memory MongoDB, so they never touch your data.

**Server (Vitest + Supertest)** covers:

- Registration, including password hashing and the password never appearing in responses.
- Field-level validation errors and duplicate-email rejection.
- Login, where a wrong password and an unknown email get the same 401 response.
- Token checks: a missing or tampered token is rejected.
- Create, read, update and delete for applications.
- Mass-assignment protection: a client cannot set `user`.
- URL and date validation, including the follow-up date check on partial updates.
- Search, regex escaping, status and overdue filters, and pagination.
- Status history tracking.
- User isolation: one user cannot read, edit or delete another user's application.
- 400 for malformed ids and 404 for missing ones, malformed JSON bodies, unknown routes, and the stats aggregation.

**Client (Vitest + React Testing Library)** covers the application form's validation and submit payload, pre-filling the form when editing, rendering server-side field errors, and the API error-message helpers.

### Manual test checklist

1. Register. Try a weak password and a duplicate email.
2. Add an application with an invalid URL, and with a follow-up date before the applied date.
3. Change the status from the list, then open the detail page and check the timeline.
4. Search with a typo, then a partial match. Filter by status, refresh the page, and confirm the filters persist.
5. Delete the last item on page 2 and confirm you're moved back to page 1.
6. Stop the API while the app is open and confirm the "Cannot reach the server" message and Retry button appear.
7. Delete the token in DevTools (`localStorage`) and confirm you're redirected to login.

## Screenshots

<!-- Replace these with real screenshots after running the app (save them to docs/screenshots/). -->

| Dashboard | Applications |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Applications list](docs/screenshots/applications.png) |

| Application detail | Validation |
| --- | --- |
| ![Detail](docs/screenshots/detail.png) | ![Validation errors](docs/screenshots/validation.png) |

## Design decisions

- **The `user` filter is applied in every query** (`findOne({ _id, user })`), rather than loading by id and then checking the owner. Another user's record returns 404, which avoids leaking that it exists.
- **Zod strips unknown fields**, so clients cannot set `user`, `statusHistory` or timestamps.
- **The date-order rule runs in a Mongoose `pre('validate')` hook.** A field validator would be skipped when only `appliedOn` changes.
- **Date-only fields are stored as midnight UTC and formatted in UTC**, so "1 Dec" never shows as "30 Nov" in other timezones.
- **Login returns the same message for an unknown email and a wrong password**, which prevents account enumeration. Login and register are also rate-limited.
- **The list page cancels the previous request** (`AbortController`) whenever the filters change, so a slow response cannot overwrite newer results.

## Known limitations

- JWTs are stored in `localStorage`. HTTP-only cookies would be safer against XSS but need CSRF protection. There is no refresh token either: users log in again after 7 days.
- There is no password reset or email verification.
- Search uses case-insensitive regex, which is fine for one user's data but would need a text index for large datasets.
- Reminders only appear in the app. There are no email or push notifications.
- The embedded database is meant for local development. Use MongoDB Atlas or a managed instance in production.

## AI development experience (Code0)

> **TODO:** fill this in from your own experience. See [`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md) for the template and suggested activities.

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) during development for:

1. **Task 1:** what I asked, how it helped, what I verified, and the outcome.
2. **Task 2:** …
3. **Task 3:** …

Overall reflection: where Code0 sped me up, where I had to correct it, and what I would do differently.
