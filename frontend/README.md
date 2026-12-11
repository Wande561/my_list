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
│   ├── workspace/       Workspace home: greeting, list cards, Today/Upcoming
│   ├── tasks/           API, full task list, row, form dialog, detail drawer
│   ├── categories/      API + sidebar (nav, add / rename / recolour / delete, user menu)
│   ├── stats/           dashboard API + lazy-loaded dashboard page
│   └── theme/           ThemeProvider (light/dark/system) + theme menu
├── layout/AppShell.tsx  sticky sidebar + content shell
├── lib/                 api client, cn(), date helpers, useHotkeys
└── routes/              ProtectedRoute
```

## Conventions

- Server state through TanStack Query; mutations invalidate `['tasks']`, `['categories']`, `['stats']`.
- Filter/sort/page state lives in the URL (`useSearchParams`), so back/forward and refresh keep the view.
- `src/lib/api.ts` attaches the bearer token, maps errors to `ApiError`, and signs the user out on any 401.
- Colours use semantic tokens defined in `src/index.css` (`bg-surface`, `text-muted`, `border-line`, ...).
  Dark mode is the `.dark` class on `<html>`; never branch on theme in components.
- The dashboard route is lazy-loaded; Recharts (~470 kB) is not in the main bundle.
