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
scripts/api-smoke.sh                    # 55 end-to-end API assertions
cd backend && ./mvnw test               # unit tests
cd frontend && npm run build            # typecheck + production build
```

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
| DELETE | `/tasks/{id}` | Delete task |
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
- **Shortcuts** - `n` new task, `/` focus search, `Esc` close panels (closes the popover first, then the modal).
- **Categories** - add, rename, recolour and delete straight from the sidebar or the workspace.
- **URL state** - on the Tasks page search, filters, sort and page live in the query string.

## Security notes

- Passwords are BCrypt-hashed; emails are normalised to lowercase.
- Every task/category query is scoped by the authenticated user id (a foreign id
  returns 404, not 403, so ids are not enumerable).
- JWT is stored in `localStorage`. Fine for a local personal tool; if this is ever
  exposed publicly, move to an httpOnly cookie + refresh tokens.

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md). Phases 0-5 are complete.
