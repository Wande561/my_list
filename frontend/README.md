# My List - frontend

React 19 + TypeScript + Vite 8 + Tailwind CSS 4.

```bash
npm install
npm run dev      # http://localhost:5173, proxies /api to localhost:8080
npm run build    # typecheck (tsc -b) + production bundle
npm run lint     # oxlint
```

## Structure

```
src/
├── components/ui/       Button, Field/Input/Select/Textarea, Modal, Spinner
├── features/
│   ├── auth/            AuthProvider, login + register pages
│   ├── tasks/           task API, list page, row, form dialog, filter bar
│   └── categories/      category API + sidebar
├── layout/AppShell.tsx  sidebar + content shell
├── lib/                 api client, cn(), date helpers
└── routes/              ProtectedRoute
```

Conventions:

- Server state through TanStack Query; mutations invalidate `['tasks']` / `['categories']`.
- Filter/sort/page state lives in the URL (`useSearchParams`), so back/forward and
  refreshes keep the view.
- `src/lib/api.ts` attaches the bearer token, maps errors to `ApiError`, and signs
  the user out on any 401.
