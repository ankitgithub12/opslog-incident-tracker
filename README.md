# OpsLog

An incident tracker for small engineering teams. Record an outage, take it through to a fix, and see what fails most and how long fixes take.

**The problem:** small teams often handle outages in chat. A week later, nobody can say what broke, who fixed it, why it happened or how long it took. OpsLog keeps that record and won't let an incident be resolved until someone writes down the root cause.

![Dashboard with unresolved incidents, average time to fix, latest incidents, top services, root cause reviews and fixes per day](docs/screenshots/dashboard.png)

## Features

- **Accounts and roles.** Anyone can register as an engineer. Admins also manage services.
- **Incidents.** Report one against a service with a severity from SEV1 to SEV4, assign it and comment on it.
- **Enforced workflow.** `Open → Investigating → Resolved → Closed`, one step at a time. Resolving requires a root cause, and closed incidents can't be changed.
- **Automatic timeline.** Every status change, assignment and comment is recorded with who did it and when.
- **Search and filters.** Filter by status, severity, service or "assigned to me". Filters stay in the URL, so refresh, Back and shared links keep them.
- **Dashboard.** Unresolved incidents by severity, average time to fix compared with the month before, the most affected services, root causes waiting for review, and fixes per day. Every number comes from the database.
- **Notifications.** A bell shows how many are unread. You are told when you are assigned or unassigned, when someone else comments on or moves an incident you reported or are assigned to, and about every new SEV1.
- **Team and on-call.** A team list, and a schedule of who is on call for the next two weeks. Admins choose who takes turns and in what order, and can put someone else on a single shift.
- **Live updates.** Pages show other people's changes within a few seconds, without a refresh and without losing what you are typing.
- **First-login tour.** A short, skippable walk around the app. You can take it again from your profile.
- **Safe simultaneous edits.** If two people update an incident's status at the same time, the second is told and shown the latest version.

## Technologies

| Part | Used |
|---|---|
| Database | MongoDB 8 with Mongoose |
| API | Node.js 24, Express 5, Zod for validation, JWT and bcrypt for login |
| Frontend | React 19, React Router, Vite, plain CSS |
| Tests | Vitest, Supertest, mongodb-memory-server, Testing Library |

## Architecture

```mermaid
flowchart LR
  React["React app<br/>(client)"] -->|"JSON over /api"| Routes
  subgraph API["Express API (server)"]
    Routes["Routes<br/>login, role and input checks"] --> Controllers["Controllers<br/>HTTP in and out"]
    Controllers --> Services["Services<br/>business rules"]
    Services --> Models["Mongoose models"]
  end
  Models --> MongoDB[(MongoDB)]
```

```text
client/src/
  api/          The only code that calls the API
  context/      Who is logged in
  hooks/        Loading data and submitting forms
  components/   Shared interface pieces
  pages/        One file per screen
server/src/
  routes/       URLs, and the checks each one needs
  controllers/  Turn requests into service calls and results into responses
  services/     Business rules
  models/       Database schemas and indexes
  validation/   Rules for incoming data
  middleware/   Login, roles, validation and error handling
server/tests/   API tests against a real MongoDB
```

### Main design decisions

- **The timeline is stored inside each incident.** A change and its history entry are saved in one write, so they can't disagree.
- **Updates only apply if nothing changed in between.** The update query includes the status the user saw. If it no longer matches, nothing is saved and the API returns 409.
- **Notifications are sent after the change is saved.** If sending fails, the change still stands and the error is logged. MongoDB deletes them after 30 days, because the timeline keeps the full history.
- **Services are deactivated, not deleted**, so old incidents always point to a real service.
- **Roles are read from the database on every request**, not from the login token, so removing someone's admin rights takes effect immediately.

### API

Every route except register, login, Google sign-in and password reset needs an `Authorization: Bearer <token>` header.

| Method and path | Purpose |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login` | Create an account, log in |
| `GET /api/auth/google`, `POST /api/auth/google` | The Google client ID, and logging in with the code from Google's window |
| `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Email a reset link, and save the new password |
| `GET /api/auth/me` | The current user |
| `GET /api/profile`, `PATCH /api/profile` | How you log in and your incident counts, and changing your name or team |
| `POST /api/profile/password` | Change your password. Ends your other sessions and returns a new token |
| `POST /api/profile/tour` | Remember that you have seen the tour |
| `GET /api/users` | People an incident can be assigned to |
| `GET /api/services` | List services |
| `POST /api/services`, `PATCH /api/services/:id` | Add or change a service (admin) |
| `GET /api/incidents` | List, with `status` (or `unresolved`), `severity`, `service`, `assignee`, `q`, `page` and `limit` |
| `POST /api/incidents`, `GET /api/incidents/:id` | Report or view an incident |
| `PATCH /api/incidents/:id/status` | Move to the next step |
| `PATCH /api/incidents/:id/assignee` | Assign or unassign |
| `POST /api/incidents/:id/comments` | Add a comment |
| `GET /api/dashboard` | Dashboard numbers. `days` (1, 7 or 30) sets the period for the latest incidents and top services |
| `GET /api/notifications` | Your notifications, with `page` and `limit` |
| `PATCH /api/notifications/:id/read`, `POST /api/notifications/read-all` | Mark one or all as read |
| `GET /api/on-call` | Who is on call, for the next `days` shifts (14 unless you say otherwise, up to 28) |
| `PUT /api/on-call/rota` | Choose who takes turns, in order (admin) |
| `PUT /api/on-call/shifts/:day` | Put someone on one shift, or go back to the rota (admin) |
| `GET /api/updates` | A version that changes whenever the data does, and your unread count. Open pages ask for it every 5 seconds |

Errors always look like `{ "error": { "code", "message", "fields" } }`, where `fields` is included only when specific fields are at fault.

## Setup

You need [Node.js 24 or newer](https://nodejs.org) and [Docker Desktop](https://www.docker.com/products/docker-desktop/). To use your own MongoDB, skip the Docker step and change `MONGODB_URI` in `server/.env`.

1. Get the code and install the packages. The first install also downloads a copy of MongoDB for the tests, which can take several minutes.

   ```bash
   git clone https://github.com/ankitgithub12/opslog-incident-tracker.git
   cd opslog-incident-tracker
   npm --prefix server install
   npm --prefix client install
   ```

2. Create the settings file. On macOS or Linux, use `cp` in place of `copy`.

   ```bash
   copy server\.env.example server\.env
   ```

3. Generate a secret, and paste it after `JWT_SECRET=` in `server/.env`.

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. Start MongoDB and add the demo data. **Seeding replaces everything in the database.**

   ```bash
   docker compose up -d
   npm --prefix server run seed
   ```

## Run it

Use two terminals:

```bash
npm --prefix server run dev
```

```bash
npm --prefix client run dev
```

Open <http://localhost:5173> and log in with a demo account. The password for all three is `opslog-demo`.

| Email | Role |
|---|---|
| `admin@opslog.test` | Admin |
| `vikram@opslog.test` | Engineer |
| `meera@opslog.test` | Engineer |

## Screenshots

| Incident list | One incident |
|---|---|
| ![Incident list with filters](docs/screenshots/incidents.png) | ![An incident with its progress, timeline and actions](docs/screenshots/incident-detail.png) |

| Login | Create account |
|---|---|
| ![Login page](docs/screenshots/login.png) | ![Registration page](docs/screenshots/register.png) |

| Services (admin) |
|---|
| ![Service management](docs/screenshots/services.png) |

| Phone: list | Phone: one incident |
|---|---|
| <img src="docs/screenshots/phone-list.png" alt="Incident list on a phone" width="260"> | <img src="docs/screenshots/phone-detail.png" alt="An incident on a phone" width="260"> |

## Testing

```bash
npm --prefix server test
npm --prefix client test
```

There are 151 API tests, which run against a real temporary MongoDB, and 90 React tests. The API tests need about 500 MB of free disk space.

The full workflow was also run in a real browser: register, report, assign, comment, investigate, resolve, close, then check the dashboard, services, search and filters. Every step passed.

Problems found and fixed while testing:

- Login and "current user" returned different fields for the same person.
- An update with nothing to change was rejected with a blank field name.
- The "Log out" button ran off the edge of phone screens.
- The SEV1 and SEV2 colors looked almost the same to color-blind people.
- A typed comment or root cause was lost if someone else changed the incident first.
- Logging in as someone else in a second tab left the first tab showing the wrong person.
- The server started even when the unique indexes that prevent duplicate accounts could not be built.
- An ID in capital letters added a false entry to the timeline, and a null character in a search caused a server error.
- Each test file started its own MongoDB, which could fill the disk. They now share one.

## Google sign-in

This is optional. Everything else works without it.

1. In the [Google Cloud Console](https://console.cloud.google.com/), create a project and set up its OAuth consent screen. While the app is in testing, add your own Google address as a test user.
2. Create an OAuth client ID of type **Web application**. Under **Authorized JavaScript origins**, add `http://localhost:5173`. You don't need a redirect URI.
3. Put both values in `server/.env`, which is never committed, and restart the server.

   ```
   GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-secret
   ```

The browser gets a one-time code from Google's window and passes it to the API. The API swaps it for the person's details using the secret, and checks that they are meant for this app and that Google has verified the email.

## Password reset emails

This is optional. Everything else works without it.

1. In [Brevo](https://www.brevo.com/), verify a sender address. Create an email template that uses `{{ params.name }}` and `{{ params.resetLink }}`, choose the sender in it, and make it active.
2. Put an API key and the template's number in `server/.env`, and restart the server.

   ```
   BREVO_API_KEY=your-key
   BREVO_RESET_TEMPLATE_ID=2
   ```

Links work once and expire after 30 minutes, and only a hash of each one is saved. Changing the password logs out every existing session. The page gives the same reply whether or not an email has an account. Each account gets at most one email a minute.

## Known limitations

- The login token is kept in `localStorage`, so a cross-site scripting bug could expose it.
- Parts of the login and registration pages are sample design text, not facts about this project: the SOC 2, uptime, system status, SSO and TLS lines, and the preview cards, including Slack alerts and automatic assignment.
- Google sign-in needs your own Google settings (see [Google sign-in](#google-sign-in)). Okta sign-in isn't connected. Without them, the buttons say so.
- Someone who registered with a password can't switch to Google for the same email. Registration doesn't check emails, so joining the two could give a stranger access.
- People can't change their email on the profile page, because the app has no way to check that a new address is theirs.
- Password reset needs your own Brevo settings (see [Password reset emails](#password-reset-emails)). Without them, the page says it isn't available.
- If a reset email can't be sent, the reason goes to the server's log. The page can't say so without showing which emails have accounts.
- There is no email verification.
- The workspace name is saved as a label on the account. Everyone shares the same incidents.
- Shifts always change over at 18:00 India time, and nobody is notified when the schedule changes. If two admins save the rota together, the last save wins.
- The login limit is counted in memory for each IP address, so it resets when the server restarts, and people in one office share it.
- Resolved incidents can't be reopened.
- Someone with an out-of-date page can replace a newer assignee without a warning. The timeline records both changes.
- If two admins edit the same service at once, the last save wins.
- An incident reported at the same moment its service is deactivated is still accepted.
- If the connection drops after an incident is saved, sending the form again creates a second one.
- Live updates ask the server every 5 seconds instead of keeping a connection open. That is simple and works on free hosting, but a much larger team would need WebSockets or server-sent events.
- Notifications appear inside the app only, not by email.
- Search covers incident titles only.
- A timeline grows inside its incident, which would need changing for incidents with thousands of comments.

## AI development experience

### Claude

Claude (Claude Code) was used to plan the project and write most of the first version, including the code, tests and this README. Commits made with it list it as co-author.

### Code0

Prompts, screenshots and full notes are in [docs/code0-log.md](docs/code0-log.md).

| Task | How Code0 helped | How it was checked | Outcome |
|---|---|---|---|
| Limit login attempts | Wrote the limiter, connected it to the login route and drafted three tests | Reviewed with Claude: broke the limiter on purpose, ran all tests and tried it on the running API | Limiter kept. One weakened test restored and one ineffective test rewritten |
| Review simultaneous updates | Explained how clashing changes are handled and pointed to comments sent while an incident is being closed | Tested with Claude: ran 90 simultaneous changes against a real database | Explanation mostly right, with three mistakes. It led to a fix for comment text being lost |
| Test the Services page | Wrote four tests and listed what they leave out | Reviewed with Claude: ran them, then broke the page in three ways | All four failed at first because of mistakes in the tests. Repaired, and they now catch each break |
