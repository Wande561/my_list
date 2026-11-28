# Roadmap

Build in vertical slices: each phase leaves something demoable.

| Phase | Status | Scope |
|---|---|---|
| 0. Scaffolding | done | Backend skeleton, React + Tailwind shell, DB config, health checks, docs |
| 1. Auth | done | `User` entity + migration, BCrypt, JWT service, register/login/me, error handling |
| 2. Tasks CRUD | done | `Task`/`Category` entities, owner-scoped service, REST API, login/register pages, task list + form |
| 3. Search, filter, sort | done | JPA Specifications, paging, search box, status/priority/category filters, sorting, URL-synced state |
| 4. UI shell | next | Layout polish, dark + light theme, task detail panel, empty/loading states, keyboard shortcuts |
| 5. Dashboard | todo | Aggregate stats endpoint, charts (completion per day, by priority/category), stat cards |
| 6. Drag and drop | todo | `position` column, reorder endpoint, `@dnd-kit` sortable list |
| 7. Subtasks | todo | Self-referencing parent task, progress rollup, indented UI |
| 8. Recurring tasks | todo | Recurrence rule columns, scheduled job spawning next occurrence |
| 9. Reminders | todo | `remind_at`, scheduled scanner, in-app notification centre (email later) |
| 10. Harden and ship | todo | JUnit + MockMvc + Testcontainers, frontend tests, Docker Compose, CI |

## Conventions

- DTOs at the boundary, entities never serialised.
- Every task/category query is scoped by the authenticated user id.
- Schema changes only through Flyway migrations; `ddl-auto: validate` catches drift.
- API errors share one JSON shape (`ApiError`).
- Client data goes through TanStack Query; no ad-hoc `useEffect` fetching.
- Sort/filter state lives in the URL so views are shareable and back/forward works.

## Phase 4 candidates

- Dark mode via Tailwind's `.dark` class on `<html>` + persisted preference.
- Task detail side panel instead of editing everything in a modal.
- Keyboard: `n` new task, `/` focus search, `Esc` close.
- Category rename/recolour in the sidebar (backend already supports PUT).
- Bulk actions (complete/delete several tasks).
