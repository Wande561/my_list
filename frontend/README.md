# My List - frontend

React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + TanStack Query + Recharts.

```bash
npm install
npm run dev      # http://localhost:5173, proxies /api to localhost:8080
npm run build    # typecheck (tsc -b) + production bundle
npm run lint     # oxlint
npm run test:e2e # Playwright (installed Chrome locally; Chromium in CI)
```

## Structure

```
src/
├── components/ui/       Button, Field/Input/Select/Textarea, Modal, Spinner
├── features/
│   ├── auth/            AuthProvider, login + register pages
│   ├── workspace/       Workspace home: greeting, quick add, list cards, Today/Upcoming
│   ├── calendar/        Month calendar with day panel
│   ├── tasks/           API, full task list, row, form dialog, detail drawer
│   ├── categories/      API + sidebar (nav, add / rename / recolour / delete, user menu)
│   ├── command/         Ctrl/Cmd K palette (actions + task search)
│   ├── notifications/   bell, unread badge, mark-read
│   ├── stats/           dashboard API + lazy-loaded dashboard page
│   └── theme/           ThemeProvider (light/dark/system) + theme menu
├── layout/AppShell.tsx  sticky sidebar + content shell
├── lib/                 api client (refresh flow), quick-add parser, cn(), dates, hotkeys
└── routes/              ProtectedRoute
```

## Conventions

- Server state through TanStack Query; mutations invalidate `['tasks']`, `['categories']`, `['stats']`.
- Filter/sort/page state lives in the URL (`useSearchParams`), so back/forward and refresh keep the view.
- `src/lib/api.ts` attaches the bearer token, maps errors to `ApiError`, and signs the user out on any 401.
- Colours use semantic tokens defined in `src/index.css` (`bg-surface`, `text-muted`, `border-line`, ...).
  Dark mode is the `.dark` class on `<html>`; never branch on theme in components.
- The dashboard route is lazy-loaded; Recharts (~470 kB) is not in the main bundle.
- Manual ordering uses `@dnd-kit`; drag handles only render when `sort=position`.
- The access token lives in memory; the API client silently refreshes via the httpOnly cookie on 401.
- PWA (manifest + Workbox) is enabled in production builds only - test with `npm run preview`.
- Subtasks live in the task drawer; recurring/reminder fields live in the task form.
- The notification bell polls `/notifications` every 60 seconds.
- Bulk selection lives on the Tasks page; the command palette is mounted in the app shell.
