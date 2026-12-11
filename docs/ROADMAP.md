# Roadmap

Build in vertical slices: each phase leaves something demoable.

| Phase | Status | Scope |
|---|---|---|
| 0. Scaffolding | done | Backend skeleton, React + Tailwind shell, DB config, health checks, docs |
| 1. Auth | done | `User` entity + migration, BCrypt, JWT service, register/login/me, error handling |
| 2. Tasks CRUD | done | `Task`/`Category` entities, owner-scoped service, REST API, login/register pages, task list + form |
| 3. Search, filter, sort | done | JPA Specifications, paging, search box, status/priority/category filters, sorting, URL-synced state |
| 4. UI shell | done | Light/dark/system theme, task detail drawer, keyboard shortcuts, category rename + recolour, sticky sidebar |
| 5. Dashboard | done | `/api/stats` aggregates, stat cards, activity chart, status split, category bars, up-next list |
| 6. Drag and drop | next | `position` column, reorder endpoint, `@dnd-kit` sortable list |
| 7. Subtasks | todo | Self-referencing parent task, progress rollup, indented UI |
| 8. Recurring tasks | todo | Recurrence rule columns, scheduled job spawning next occurrence |
| 9. Reminders | todo | `remind_at`, scheduled scanner, in-app notification centre (email later) |
| 10. Harden and ship | todo | JUnit + MockMvc + Testcontainers, frontend tests, Docker Compose, CI |

## Done in phases 4 and 5

- Semantic colour tokens (`--canvas`, `--surface`, `--line`, `--fg`, `--muted`, `--brand-soft`) with a
  `.dark` override, so components use `bg-surface`/`text-muted` instead of hard-coded slate values.
- Theme menu (light/dark/system) with `localStorage` persistence and an inline pre-paint script.
- Task detail drawer, `n` / `/` / `Esc` shortcuts, sidebar category editing.
- `GET /api/stats?days=N` (clamped 7-90): totals, status/priority maps, category counts including
  uncategorised, overdue/due-today/completed-today, and a `generate_series` daily trend.
- Dashboard route is lazy-loaded so Recharts stays out of the main bundle.

## UI system (refinement)

- `Dropdown`, `DatePicker` and `SegmentedControl` replace every native `<select>` and date input.
- Popovers are portaled to `document.body` with fixed positioning, flip when space runs out and
  follow scroll/resize, so they never clip inside the modal or drawer.
- `Esc` is capture-phase: it closes the popover first and only then the modal behind it.
- Keyboard: arrows, Home/End, Enter/Space, Tab and Esc on dropdowns; arrows/PageUp/PageDown/Enter
  on the calendar.
- Dark-first palette with an orange accent; light mode keeps the same tokens with fixed contrast.

## Responsive behaviour

- `< 768px`: bottom sheet (full width, rounded top, `92dvh` cap, safe-area footer padding).
- `768-1023px`: no sidebar - the compact top bar carries Workspace/Tasks/Dashboard; dialogs are centred.
- `>= 1024px`: flat sidebar with Workspace, Tasks, Dashboard and category lists.
- Mobile form stacks due date/category; filter dropdowns share a row; stat cards use a 2x2 grid.
- Tested at 360, 390, 412, 645, 700, 768, 820, 900, 1024 and 844x390 - no horizontal overflow.

## Workspace home

- Time-based greeting with the user's first name in gold italic, today's date, and a list summary.
- One tinted card per category (colour derived from the category colour) showing task count, an arrow to
  the filtered list, the first three tasks with quick-complete checkboxes, and an "Add list" card.
- Today / Upcoming sections split by a divider; overdue items are highlighted in red.
- Status segmented control (All / Pending / In progress / Done) and priority/sort dropdowns filter the
  cards and lists client-side.
- `/tasks` remains the full searchable/filterable list; `/dashboard` holds the stats view.

## Conventions

- DTOs at the boundary, entities never serialised.
- Every task/category query is scoped by the authenticated user id.
- Schema changes only through Flyway migrations; `ddl-auto: validate` catches drift.
- API errors share one JSON shape (`ApiError`).
- Client data goes through TanStack Query; no ad-hoc `useEffect` fetching.
- Sort/filter state lives in the URL so views are shareable and back/forward works.
- Colours come from semantic tokens, never raw slate values, so theming stays in one place.
- No native `<select>` or `<input type="date">`; use `Dropdown` / `DatePicker` so popovers match the theme.

## Phase 6 candidates

- `position` column + bulk reorder endpoint; `@dnd-kit/sortable` on the task list.
- Cross-status drag (drop into Done completes the task).
- Optimistic reorder with rollback on failure.

## Reliability (wave 1)

- 21 backend tests: unit plus MockMvc integration against a real Postgres (`itest` schema,
  created by Flyway). Covers auth, validation, owner isolation, filters/sort/paging, categories
  and stats - so migrations and SQL are exercised too.
- Playwright E2E: register → create → complete → filter → search → delete/undo, wrong-password
  error and the 404 page.
- GitHub Actions CI: backend `verify` (Postgres service), frontend build + lint, and E2E against a
  started API.
- Error boundary with retry/reload, a dedicated 404 route, and undoable deletes instead of a
  blocking confirm dialog.
- `scripts/backup-db.sh` writes gzipped dumps and prunes older ones (cron in the README).

## Wave 2 - daily driver

- **Auth**: 15-minute access tokens kept in memory, rotating opaque refresh tokens hashed in
  `refresh_tokens` and sent as an httpOnly/SameSite=Lax cookie, logout revocation, and login
  throttling (5 failures per email/IP per 15 minutes). 29 backend tests cover the flows.
- **Deploy**: multi-stage Dockerfiles, nginx SPA + `/api` proxy, Docker Compose for
  Postgres/API/web, optional Caddy HTTPS profile, `.env.example`, and the backup script.
- **Calendar**: month grid with per-day task chips (dots on mobile), day panel with quick-complete,
  and "Add task" prefilled with the selected date.
- **Quick add**: `!high`, `#Personal`, today/tomorrow/next week/weekday parsing with a live preview.
- **Manual ordering**: `position` column (V4), `PATCH /api/tasks/order`, `@dnd-kit` sortable card
  grid, optimistic save with rollback on failure.
- **PWA**: manifest, maskable icons and a Workbox service worker with an offline app shell.


## Wave 3 - depth

- **Subtasks**: `parent_task_id` (V5), one level deep, inherited list, progress rollup and a dedicated
  endpoint. Excluded from top-level lists and stats; deleting a parent cascades.
- **Recurring tasks**: `recurrence` (V6) with Daily/Weekly/Monthly. Completing a task spawns exactly
  one next occurrence (`spawned_at` guard) with the advanced due date.
- **Reminders**: `remind_at`/`reminded_at`, a scheduled scanner every 60 seconds, and an in-app
  notification centre (`notifications`, V7) with unread badge and mark-all-read.
- **Weekly review**: dashboard strip with completed/created counts, best day and slipped tasks.
- 39 backend tests and 7 Playwright flows.


## Wave 4 - speed

- **Search**: V8 installs `pg_trgm` in `public` and adds GIN trigram indexes for titles, descriptions
  and list names; search now also matches the list name.
- **Bulk actions**: `PATCH /tasks/bulk/status`, `PATCH /tasks/bulk/move`, `POST /tasks/bulk/delete`
  (owner-scoped, recurring spawn respected) plus a multi-select bar on the Tasks page.
- **Command palette**: `Ctrl/Cmd K` overlay with page actions, theme toggle and debounced task search.
- **Export**: `GET /export` returns lists and tasks; the user menu downloads it as JSON.
- 47 backend tests and 10 Playwright flows.
