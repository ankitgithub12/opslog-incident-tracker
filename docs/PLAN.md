# OpsLog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps marked **[Code0]** must be done by the developer in the Code0 extension. Stop and hand over when you reach one.

> **What changed during the build:** Code0 could not log in, so the steps marked **[Code0]** were built with Claude instead. Real Code0 activities are listed in [code0-log.md](code0-log.md).

**Goal:** Build a MERN incident tracker that lets a small engineering team record outages, move them through an enforced workflow, and see what fails most and how long fixes take.

**Architecture:** An Express REST API (routes → controllers → services → models) backed by MongoDB, and a separate React single-page app. Business rules live only in the service layer. Each incident embeds its own timeline, so a status change and its history entry are saved in one atomic write.

**Tech stack:** Node.js 24, Express 5, Mongoose, Zod, JWT, bcryptjs, React with Vite, React Router, Vitest, Supertest, mongodb-memory-server, Testing Library.

**Spec:** The assessment email plus the "Design" section below.

## Global Constraints

- MongoDB, Express.js, React.js and Node.js are all required.
- Code0 (`frigga.code0`) must be used, with 3–5 real activities documented: how it helped, what was independently verified, the outcome.
- Public GitHub repository, submitted within 72 hours of receiving the email.
- README must have the nine sections listed in Task 9.
- JavaScript with ES modules (`"type": "module"`) in both packages.
- No secrets in Git. Commit `.env.example`, never `.env`.
- Every API error has the shape `{ error: { code, message, fields? } }`.
- The developer must be able to explain every file. Don't commit code you can't explain.

## Review Focus

Likely real-world failures, each pinned by a test in the task shown:

1. Two people change the same incident at once: the second gets 409, and only one timeline entry is added (Task 5).
2. Search text contains regex characters such as `(` or `.*`: treated as plain text, no 500 (Task 4).
3. A malformed ID in the URL: 400, not 500 (Task 4).
4. Dashboard with no incidents: zeros and "No data yet", not `NaN` (Tasks 6 and 8).
5. Token expires while the app is open: user returns to login with a message (Task 7).

---

## Design

### Roles

| Action | Engineer | Admin |
|---|---|---|
| View everything; create, assign, comment on and progress incidents | Yes | Yes |
| Create, edit and deactivate services | No | Yes |

Public registration always creates an engineer. The admin comes from the seed script.

### Data model

**User:** `name`, `email` (unique, lowercase), `passwordHash` (never returned), `role: 'admin' | 'engineer'`, timestamps

**Service:** `name` (unique), `description`, `isActive` (default `true`), timestamps

**Incident:**
- `title` (5–120 characters), `description` (10–2000)
- `severity: 'SEV1' | 'SEV2' | 'SEV3' | 'SEV4'`
- `status: 'open' | 'investigating' | 'resolved' | 'closed'` (default `open`)
- `service` (Service ref), `reportedBy` (User ref), `assignee` (User ref or `null`)
- `rootCause` (10–2000 when resolving, otherwise `null`), `resolvedAt` (Date or `null`)
- `timeline[]`: `{ type: 'created' | 'status_changed' | 'assigned' | 'comment', actor, message, from, to, at }`
- Indexes: `{ status: 1, severity: 1 }`, `{ service: 1 }`, `{ createdAt: -1 }`

Services are deactivated, not deleted, so old incidents keep a valid reference.

### Workflow

`open → investigating → resolved → closed`

Forward only, one step at a time. Resolving requires `rootCause` and sets `resolvedAt`. Closed incidents reject assignment and comments. Reopening is a future improvement.

### API

All routes except register and login need `Authorization: Bearer <token>`.

| Method and path | Purpose | Success |
|---|---|---|
| POST `/api/auth/register` | Create an engineer | 201 `{ token, user }` |
| POST `/api/auth/login` | Log in | 200 `{ token, user }` |
| GET `/api/auth/me` | Current user | 200 `{ user }` |
| GET `/api/users` | Assignee options | 200 `{ users }` |
| GET `/api/services` | List services | 200 `{ services }` |
| POST `/api/services` | Create (admin) | 201 `{ service }` |
| PATCH `/api/services/:id` | Edit or deactivate (admin) | 200 `{ service }` |
| GET `/api/incidents` | Filters: `status, severity, service, assignee, q, page, limit` | 200 `{ items, page, limit, total, totalPages }` |
| POST `/api/incidents` | Create | 201 `{ incident }` |
| GET `/api/incidents/:id` | Detail with timeline | 200 `{ incident }` |
| PATCH `/api/incidents/:id/status` | Body `{ status, rootCause? }` | 200 `{ incident }` |
| PATCH `/api/incidents/:id/assignee` | Body `{ assigneeId }`, may be `null` | 200 `{ incident }` |
| POST `/api/incidents/:id/comments` | Body `{ message }` | 201 `{ incident }` |
| GET `/api/dashboard` | Metrics | 200, shape in Task 6 |

Error codes: `VALIDATION_ERROR` 400, `UNAUTHENTICATED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `DUPLICATE` 409, `INVALID_TRANSITION` 409, `CONFLICT` 409, `INTERNAL` 500.

### File structure

```text
docker-compose.yml              MongoDB for local development
server/
  src/
    app.js                      Builds the Express app, no listening
    server.js                   Connects to MongoDB and listens
    config/env.js               Reads and validates environment variables
    constants.js                Roles, severities, statuses
    models/                     User.js  Service.js  Incident.js
    validation/                 auth.js  service.js  incident.js
    middleware/                 authenticate.js  requireRole.js  validate.js  errorHandler.js
    services/                   authService.js  serviceService.js  incidentService.js
                                incidentWorkflow.js  dashboardService.js
    controllers/                One file per route group
    routes/                     One file per route group
    utils/AppError.js
    seed.js
  tests/                        helpers.js and one test file per route group
client/
  src/
    api/client.js               The only file that calls fetch
    context/AuthContext.jsx
    components/                 ProtectedRoute, Layout, SeverityBadge, StatusBadge,
                                Timeline, StatusActions, Pagination, FormError
    pages/                      Login, Register, Dashboard, IncidentList,
                                IncidentNew, IncidentDetail, Services
docs/                           PLAN.md  code0-log.md  screenshots/
README.md
```

### Out of scope

Real-time updates, email alerts, file uploads, microservices, Kubernetes, password reset, reopening incidents.

---

## Schedule

| By the end of | Finished |
|---|---|
| Day 1 | Tasks 1–4: working, tested API for login, services and incidents |
| Day 2 | Tasks 5–7: workflow, dashboard API, login screens |
| Day 3 | Tasks 8–9: remaining screens, README, submission |

If you run late, cut the Services page (seed the services instead) and then pagination controls. Don't cut tests, the workflow or the README.

## Code0 activities

| # | Task | Activity |
|---|---|---|
| 1 | 4 | Incident schema and validation |
| 2 | 4 | API tests for listing and filtering |
| 3 | 5 | Status-change logic |
| 4 | 6 | Dashboard aggregation |
| 5 | Any | Debug or refactor one real problem that comes up |

Fill in `docs/code0-log.md` as you work, once per activity: **prompt used, what Code0 produced, what I changed and why, how I verified it, outcome, screenshot**. Record poor suggestions too. They show you checked the output.

---

## Tasks

### Task 1: Foundation and error handling

**Files:** Create `.gitignore`, `docker-compose.yml`, `docs/code0-log.md`, `server/package.json`, `server/.env.example`, `server/src/{app,server,constants}.js`, `server/src/config/env.js`, `server/src/utils/AppError.js`, `server/src/middleware/{validate,errorHandler}.js`, `server/tests/{helpers,app.test}.js`

**Produces:**
- `createApp(): Express`
- `new AppError(status: number, code: string, message: string, fields?: object)`
- `validate({ body?, query?, params? })`: Zod schemas; parsed values go on `req.valid` because `req.query` is read-only in Express 5
- `ROLES`, `SEVERITIES`, `STATUSES` arrays
- Test helpers `startDb()`, `clearDb()`, `stopDb()`

- [ ] **Step 1:** Open Code0 in VS Code and confirm it responds to a prompt. Do this first, because the submission depends on it.
- [ ] **Step 2:** Run `git init`, then ignore `node_modules`, `.env`, `dist` and `coverage`.
- [ ] **Step 3:** Set up the server package with scripts `dev`, `start`, `test` (`vitest run`) and `seed`. Compose runs `mongo:8` on port 27017 with a named volume. Env vars: `PORT=5000`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=8h`, `CLIENT_ORIGIN=http://localhost:5173`. Startup fails with a clear message if a required one is missing.
- [ ] **Step 4:** Write failing tests:
  - `GET /api/health` → 200 `{ status: 'ok' }`
  - `GET /api/nope` → 404 with `error.code === 'NOT_FOUND'`
  - invalid JSON body → 400 with `error.code === 'VALIDATION_ERROR'`
- [ ] **Step 5:** Implement until `npm test` passes. `errorHandler` maps `AppError`, Zod errors, malformed JSON and Mongo duplicate key 11000. Anything else is logged and returned as a generic 500 with no stack trace.
- [ ] **Step 6:** Run `docker compose up -d` and `npm run dev`, then open `http://localhost:5000/api/health`. Commit: `chore: set up API foundation`.

### Task 2: Authentication

**Files:** Create `models/User.js`, `validation/auth.js`, `services/authService.js`, `middleware/{authenticate,requireRole}.js`, auth and users controllers and routes, `tests/auth.test.js`. Modify `app.js`, `tests/helpers.js`.

**Produces:**
- `authenticate`: sets `req.user = { id, name, email, role }`
- `requireRole(...roles)`
- Test helper `createUser(role = 'engineer'): Promise<{ user, token }>`

- [ ] **Step 1:** Write failing tests:
  - register → 201, role `engineer`, no `passwordHash` in the response
  - register with `role: 'admin'` in the body → the saved role is still `engineer`
  - duplicate email in different letter case → 409 `DUPLICATE`
  - password under 8 characters → 400 with `fields.password`
  - wrong password and unknown email → 401 with the same message
  - `/api/auth/me` with a missing, invalid or expired token → 401
  - `GET /api/users` → each user has only `id`, `name` and `role`
- [ ] **Step 2:** Run `npm test` and confirm they fail.
- [ ] **Step 3:** Implement. Use bcrypt cost 10 and limit passwords to 72 bytes, bcrypt's maximum. The JWT holds only the user ID, and the role is read from the database on each request.
- [ ] **Step 4:** Run `npm test`, expect all passing. Commit: `feat: add authentication and roles`.

### Task 3: Services

**Files:** Create `models/Service.js`, `validation/service.js`, `services/serviceService.js`, controller, route, `tests/services.test.js`. Modify `app.js`, `tests/helpers.js`.

**Produces:** Test helper `createService(overrides?): Promise<Service>`

- [ ] **Step 1:** Write failing tests:
  - engineer creates a service → 403; admin → 201
  - duplicate name → 409
  - admin sends `{ isActive: false }` → 200, and the service still appears in the list
- [ ] **Step 2:** Implement until `npm test` passes. Commit: `feat: add service management`.

### Task 4: Create, list and view incidents

**Files:** Create `models/Incident.js`, `validation/incident.js`, `services/incidentService.js`, controller, route, `tests/incidents.test.js`. Modify `app.js`, `tests/helpers.js`.

**Produces:**
- `createIncident(data, actorId)`, `listIncidents(filters)`, `getIncident(id)`
- Test helper `createIncidentFor(user, overrides?): Promise<Incident>`

- [ ] **Step 1 [Code0]:** Generate the Mongoose schema and Zod validation from the data model above. Check every limit, enum and index against this plan, then log the activity.
- [ ] **Step 2:** Write failing tests for creating and viewing:
  - create → 201, status `open`, one `created` timeline entry, `reportedBy` is the caller
  - missing title → 400 with `fields.title`; unknown or inactive service → 400
  - `GET /api/incidents/not-an-id` → 400; valid but unknown ID → 404
- [ ] **Step 3 [Code0]:** Generate the listing tests, make sure these cases exist, and log the activity:
  - filtering by status and severity together returns only matches
  - 12 incidents with `page=2&limit=5` → 5 items, `total: 12`, `totalPages: 3`
  - `q=(` and `q=.*` → 200, matching only titles that contain that literal text
  - `limit=1000` → 400 (maximum 50, default 10)
- [ ] **Step 4:** Implement. Sort newest first, escape regex characters in `q`, and leave `timeline` out of list results.
- [ ] **Step 5:** Break the status filter on purpose and confirm a listing test fails, then restore it. This proves the generated tests check something.
- [ ] **Step 6:** Run `npm test`, expect all passing. Commit: `feat: add incident creation and listing`.

### Task 5: Workflow, assignment and comments

**Files:** Create `services/incidentWorkflow.js`, `tests/incidentWorkflow.test.js`. Modify `services/incidentService.js`, `validation/incident.js`, incident controller and route.

**Produces:**
- `canTransition(from: string, to: string): boolean`
- `changeStatus(id, { status, rootCause }, actorId)`, `assignIncident(id, assigneeId, actorId)`, `addComment(id, message, actorId)`

- [ ] **Step 1:** Write failing tests:
  - `canTransition` is true for exactly 3 of the 16 status pairs
  - `open → resolved` → 409 `INVALID_TRANSITION`
  - resolving with a missing or whitespace-only `rootCause` → 400 with `fields.rootCause`
  - resolving correctly sets `resolvedAt` and adds a `status_changed` entry with `from` and `to`
  - two simultaneous `open → investigating` requests → one 200, one 409, one new timeline entry
  - assigning an unknown user → 400; `assigneeId: null` unassigns
  - commenting on or assigning a closed incident → 409
- [ ] **Step 2 [Code0]:** Generate `canTransition` and `changeStatus`, then log the activity. The update must be atomic:

```js
Incident.findOneAndUpdate(
  { _id: id, status: currentStatus },
  { $set: changes, $push: { timeline: entry } },
  { returnDocument: 'after', runValidators: true }
)
```

  A `null` result means someone else changed the incident first, so return 409 `CONFLICT`. A plain read followed by `save()` can let both requests through. If Code0 suggests that, it's a good example for your log.
- [ ] **Step 3:** Implement assignment and comments the same way, with `status: { $ne: 'closed' }` in the filter.
- [ ] **Step 4:** Run `npm test`, expect all passing. Commit: `feat: enforce incident workflow`.

### Task 6: Dashboard API and seed data

**Files:** Create `services/dashboardService.js`, controller, route, `src/seed.js`, `tests/dashboard.test.js`. Modify `app.js`.

**Produces:** `getDashboard()` returning:

```js
{
  openBySeverity: { SEV1: 0, SEV2: 0, SEV3: 0, SEV4: 0 }, // open + investigating
  avgResolutionMinutes: null,                              // number once one is resolved
  topServices: [{ serviceId, name, count }]                // all incidents, top 5
}
```

- [ ] **Step 1:** Write failing tests:
  - empty database → exactly the values above, with `topServices: []`
  - incidents resolved after 30 and 90 minutes → `avgResolutionMinutes === 60`
  - resolved and closed incidents are not counted in `openBySeverity`
  - six services with incidents → five returned, highest count first
- [ ] **Step 2 [Code0]:** Generate the aggregation. Work out one small dataset by hand and compare the results, then log the activity.
- [ ] **Step 3:** Write the seed: 1 admin, 2 engineers, 4 services and about 15 incidents across every status and severity, with varied resolution times. It clears existing data first, so it must refuse to run when `NODE_ENV=production`.
- [ ] **Step 4:** Run `npm test` and `npm run seed`. Commit: `feat: add dashboard metrics and seed data`.

### Task 7: React foundation and login

**Files:** Create the Vite app in `client/`, `api/client.js`, `context/AuthContext.jsx`, `components/{ProtectedRoute,Layout,FormError}.jsx`, `pages/{Login,Register}.jsx`, and tests beside the files they cover.

**Produces:**
- `api.get(path)`, `api.post(path, body)`, `api.patch(path, body)`: resolve to JSON, or throw `ApiError { status, code, message, fields }`
- `useAuth(): { user, loading, login, register, logout }`

- [ ] **Step 1:** Create the app and proxy `/api` to `http://localhost:5000` in `vite.config.js`.
- [ ] **Step 2:** Write failing tests:
  - visiting a protected page while logged out shows login
  - a failed login shows the server's message and keeps the typed email
  - a 401 on a logged-in request clears the token and shows "Your session has expired. Please log in again."
  - a network failure shows "Can't reach the server. Please try again."
- [ ] **Step 3:** Implement. Store the token in `localStorage` and restore the session through `/api/auth/me`.
- [ ] **Step 4:** Run `npm test`, then log in with a seeded user in the browser. Commit: `feat: add React app and login`.

### Task 8: Application screens

**Files:** Create the remaining pages and components from the file structure, plus `StatusActions.test.jsx` and `Dashboard.test.jsx`.

- [ ] **Step 1:** Write failing tests:
  - `StatusActions` shows only the next valid step for each status, and nothing when closed
  - "Resolve" asks for a root cause before sending
  - the dashboard shows "No data yet" when `avgResolutionMinutes` is `null`
- [ ] **Step 2:** Build the incident list. Keep filters and page in the URL so refresh and Back work. Changing a filter returns to page 1.
- [ ] **Step 3:** Build the create form and detail page (timeline, status, assignee, comments). Disable submit buttons while saving. On 409, show the message and reload the incident.
- [ ] **Step 4:** Build the dashboard and the admin-only Services page.
- [ ] **Step 5:** Give every page loading, empty and error states. Check it at 375px wide and using only the keyboard.
- [ ] **Step 6:** Walk through the full workflow in the browser and record pass or fail for the README: register → create → assign → comment → investigate → resolve → close → dashboard updates. Also confirm an engineer can't manage services.
- [ ] **Step 7:** Commit each page separately, for example `feat: add incident list`.

### Task 9: README and submission

**Files:** Create `README.md`, `docs/screenshots/`. Complete `docs/code0-log.md`.

- [ ] **Step 1:** Finish Code0 activity 5 using a real bug or refactor.
- [ ] **Step 2:** Write the README with the nine required sections: (1) name and description, (2) features, (3) technologies, (4) architecture with a diagram, (5) setup, (6) how to run, (7) screenshots or demo, (8) AI development experience, (9) 3–5 specific Code0 tasks. Add test results, seeded demo logins and known limitations.
- [ ] **Step 3:** In the AI section, credit Code0 only for what it did, and name any other AI tool used, including for this plan.
- [ ] **Step 4:** List known limitations: token in `localStorage`, no login rate limiting, no password reset, no reopening, timelines grow inside the incident document.
- [ ] **Step 5:** Clone the repository into a new folder and follow only the README. Fix anything that doesn't work.
- [ ] **Step 6:** Check `git ls-files` for `.env` and scan the history for secrets. Push to a public GitHub repository, open it in a private browser window, and send the link.

---

## Questions to be ready for

- Why is the timeline embedded in the incident instead of stored in its own collection?
- What happens when two people update the same incident at once?
- Why are services deactivated instead of deleted?
- Why is the role read from the database instead of the token?
- How is average resolution time calculated, and what does it leave out?
- What did Code0 get wrong, and how did you notice?
