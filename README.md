# My List

A personal to-do app for work and life: tasks with categories, priorities, due dates and statuses, plus search, filtering, sorting and a productivity dashboard.

![Workspace in dark mode](docs/screenshots/workspace-dark.png)

| Workspace (light) | Tasks | Dashboard |
|---|---|---|
| ![Workspace light](docs/screenshots/workspace-light.png) | ![Tasks](docs/screenshots/tasks-dark.png) | ![Dashboard](docs/screenshots/dashboard-dark.png) |

| Workspace on mobile |
|---|
| ![Workspace mobile](docs/screenshots/workspace-mobile.png) |

## Stack

| Layer | Tech |
|---|---|
| Language | Java 17 |
| Backend | Spring Boot 4.2 (MVC, Security 7, Data JPA, Validation, Actuator) |
| Database | PostgreSQL 16 + Flyway migrations |
| Auth | Stateless JWT (HS256, 7 day expiry) |
| Frontend | React 19 + TypeScript + Vite 8 |
| Styling | Tailwind CSS 4 |
| Client state | TanStack Query + React Router |

## Layout

```
backend/    Spring Boot API (Maven wrapper included - no Maven install needed)
frontend/   React + Vite + Tailwind app
docs/       Roadmap and notes
scripts/    api-smoke.sh end-to-end API check
```

## Prerequisites

- Java 17+
- Node 20.19+ (22 LTS recommended)
- PostgreSQL 16 running locally

## Database setup

```bash
sudo -u postgres psql -c "CREATE USER mylist WITH PASSWORD 'mylist';"
sudo -u postgres psql -c "CREATE DATABASE mylist OWNER mylist;"
```

Then copy the credentials template and edit it:

```bash
cp backend/src/main/resources/application-local.yml.example \
   backend/src/main/resources/application-local.yml
```

`application-local.yml` is gitignored. Env vars `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
override it, and `JWT_SECRET` overrides the dev signing key.

Flyway owns the schema (`ddl-auto: validate`). New migrations go in
`backend/src/main/resources/db/migration`.

## Run

Backend (port 8080):

```bash
cd backend && ./mvnw spring-boot:run
```

Frontend (port 5173, proxies `/api` to the backend). If 5173 is busy, Vite picks the
next free port, or pass one explicitly: `npm run dev -- --port 5174`. In dev the
backend accepts any localhost origin (`app.cors.allowed-origin-patterns`), so the
port can change freely:

```bash
cd frontend && npm install && npm run dev
```

First visit `/register`, create an account, and you get Work, Personal and
Studies categories seeded automatically.

Checks:

```bash
curl localhost:8080/api/health          # {"status":"ok","database":"up",...}
scripts/api-smoke.sh                    # 55 curl-level API assertions
cd backend && ./mvnw test               # 47 unit + integration tests (real Postgres)
cd frontend && npm run build            # typecheck + production build
cd frontend && npm run lint             # oxlint
cd frontend && npm run test:e2e         # Playwright: register → task → done → undo, auth error, 404
```

## Testing

| Layer | Command | What it covers |
|---|---|---|
| Backend | `cd backend && ./mvnw test` | Auth (register/login/me, validation, duplicate email, 401s), tasks CRUD, filters/sort/paging, owner isolation, categories, stats |
| E2E | `cd frontend && npm run test:e2e` | Register → create → complete → filter → search → delete + undo, wrong password, 404 |
| API smoke | `scripts/api-smoke.sh` | 55 assertions against a running stack (health, auth, filters, stats) |

Backend integration tests run against a **real Postgres** in the `itest` schema, so Flyway
migrations and SQL are exercised. The schema is created automatically. Override the target with
`TEST_DB_URL`, `TEST_DB_USERNAME`, `TEST_DB_PASSWORD` (CI points them at a Postgres service).

Playwright uses your installed Chrome locally; run `npx playwright install chromium` once if you
prefer the bundled browser.

## CI

`.github/workflows/ci.yml` runs three jobs on every push and PR:

1. **backend** - `./mvnw verify` against a Postgres 16 service.
2. **frontend** - `npm ci`, typecheck/build, lint.
3. **e2e** - builds and starts the API, then runs Playwright against it.

## Backups

```bash
scripts/backup-db.sh        # gzipped dump in ~/mylist-backups, prunes after 14 days
```

Nightly cron:

```cron
0 2 * * * /home/wande/Desktop/workspace/my_list/scripts/backup-db.sh >> "$HOME/mylist-backup.log" 2>&1
```

Override `BACKUP_DIR`, `RETENTION_DAYS`, `DB_NAME`, `DB_USERNAME` and `DB_PASSWORD` as needed.


## API

All routes are under `/api`. Everything except health and the auth entry points
requires `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Service + database status (public) |
| POST | `/auth/register` | Create account, returns token |
| POST | `/auth/login` | Sign in, returns token |
| GET | `/auth/me` | Current user |
| GET | `/categories` | List categories |
| POST | `/categories` | Create category |
| PUT | `/categories/{id}` | Rename / recolour |
| DELETE | `/categories/{id}` | Delete (tasks become uncategorised) |
| GET | `/tasks` | List with search, filters, sort, paging |
| POST | `/tasks` | Create task |
| GET | `/tasks/{id}` | Single task |
| PUT | `/tasks/{id}` | Full update |
| PATCH | `/tasks/{id}/status` | `{"status":"COMPLETED"}` |
| GET | `/tasks/{id}/subtasks` | Subtasks of a task |
| PATCH | `/tasks/order` | Persist manual order (`orderedIds`) |
| PATCH | `/tasks/bulk/status` | Complete/reopen many tasks |
| PATCH | `/tasks/bulk/move` | Move many tasks to a list |
| POST | `/tasks/bulk/delete` | Delete many tasks |
| GET | `/export` | JSON export of lists and tasks |
| DELETE | `/tasks/{id}` | Delete task (subtasks cascade) |
| GET | `/notifications` | Recent reminders + unread count |
| POST | `/notifications/{id}/read` | Mark one read |
| POST | `/notifications/read-all` | Mark all read |
| GET | `/stats` | Dashboard aggregates, `?days=7`..`90` |

`GET /tasks` query parameters:

| Param | Values |
|---|---|
| `search` | matches title and description, case-insensitive |
| `status` | `PENDING`, `IN_PROGRESS`, `COMPLETED` |
| `priority` | `LOW`, `MEDIUM`, `HIGH` |
| `categoryId` | category UUID |
| `dueBefore`, `dueAfter` | `YYYY-MM-DD` |
| `overdue` | `true` - past due and not completed |
| `sort` | `createdAt`, `updatedAt`, `dueDate`, `title`, `priority`, `status` |
| `direction` | `asc`, `desc` |
| `page`, `size` | page number (0-based), page size (max 100) |

Priority and status sort by meaning (HIGH first, PENDING first), not alphabetically.

Errors use one shape: `{ "timestamp", "status", "error", "message", "path" }`,
plus `fieldErrors` for validation failures.

## Interface

The UI is dark-first, with a warm near-black canvas, floating panels, rounded cards and an orange/gold accent.
A light theme uses the same tokens.

- **Workspace** (home) - time-based greeting, a card per list with open task counts and quick-complete
  checkboxes, a dashed "Add list" card, and Today / Upcoming sections split by a divider.
- **Tasks** - the full list: search, status/priority/category filters, sorting, pagination, task drawer.
- **Task form** - segmented status/priority controls, a custom dropdown for categories and a
  calendar popover for due dates. All popovers are portaled, so they never clip inside the modal.
- **Dropdowns** - every select is a custom listbox with keyboard support (arrows, Home/End,
  Enter, Esc), colour dots and a check on the current value.
- **Dashboard** - warm summary cards with amber icon bubbles, label/value stats, a divider and a footer
  nudge with a Tasks/Review pill; plus a 7, 14 or 30 day created-vs-completed chart, status split with
  completion rate, per-category bars, and an "up next" list.
- **Subtasks** - one level deep, created from the task drawer, with a progress bar and rollup count;
  they are excluded from top-level lists and stats.
- **Recurring tasks** - Daily/Weekly/Monthly; completing one spawns the next occurrence (once) with the
  advanced due date.
- **Reminders** - set a date-time on a task; a server-side scan every minute writes an in-app
  notification, shown in the bell with unread badge and "mark all read".
- **Weekly review** - a dashboard strip with completed/created counts, best day and the overdue
  ("slipped") tasks.
- **Bulk actions** - Select mode on the Tasks page: multi-select, complete/reopen, move to a list or
  delete in one action.
- **Command palette** - `Ctrl/⌘ K` (or the workspace search button) to jump to pages, switch theme
  or search tasks.
- **Export** - download a JSON snapshot of lists and tasks from the user menu.
- **Calendar** - month grid with task chips per day, task dots on mobile, day panel with quick-complete and
  "Add task" for that date.
- **Quick add** - one input on the workspace parses `Pay rent tomorrow !high #Personal` into title, due date,
  priority and list.
- **Manual order** - choose "Manual order" in the Tasks sort menu and drag the grip handle on a card;
  the order is persisted server-side (`position`).
- **PWA** - manifest + service worker make it installable with an offline shell (assets cached, API live).
- **Shortcuts** - `n` new task, `/` focus search, `Esc` close panels (closes the popover first, then the modal).
- **Categories** - add, rename, recolour and delete straight from the sidebar or the workspace.
- **URL state** - on the Tasks page search, filters, sort and page live in the query string.

## Security notes

- Passwords are BCrypt-hashed; emails are normalised to lowercase.
- Every task/category query is scoped by the authenticated user id (a foreign id
  returns 404, not 403, so ids are not enumerable).
- **Access tokens** are short-lived (15 minutes) and kept in memory only.
- **Refresh tokens** are opaque, hashed in the database, rotated on every use and sent as an
  `httpOnly`, `SameSite=Lax` cookie scoped to `/api/auth` (30 days). Logout revokes the token.
- Failed logins are throttled: 5 attempts per email/IP per 15 minutes, then `429`.
- Set `COOKIE_SECURE=true` and `JWT_SECRET` when serving over HTTPS.

## Deploy (Docker)

```bash
cp .env.example .env      # set POSTGRES_PASSWORD and JWT_SECRET
docker compose up -d --build
```

Open <http://localhost:8081>. The stack is Postgres + Spring API + nginx (SPA + `/api` proxy).

HTTPS with automatic certificates:

```bash
# .env: DOMAIN=your-domain.example, COOKIE_SECURE=true
docker compose --profile https up -d
```

Caddy fronts the web container on 80/443. Backups work with `docker compose exec db pg_dump ...` or
the `scripts/backup-db.sh` from the host.

## Search

Search matches task titles, descriptions and list names, case-insensitively. Migration V8 installs
`pg_trgm` in `public` and adds GIN trigram indexes, so the existing substring search stays fast as
the task count grows.

## Reminders and recurring tasks

- The API scans for due reminders every 60 seconds (`app.reminders.scan-interval`) and writes a
  notification row; each reminder fires once. Marking a task complete cancels pending reminders.
- Completing a recurring task creates the next occurrence and marks the completed instance as spawned
  so re-opening/completing it again cannot duplicate the series.
- Notifications are in-app only; email delivery is a later addition.

## PWA

The production build ships `manifest.webmanifest`, icons and a Workbox service worker with an offline
shell. Install it from the browser menu ("Install app"). The service worker is disabled in `vite dev`,
so PWA testing needs `npm run build && npm run preview` (or the Docker image).

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md). Phases 0-5 are complete.
