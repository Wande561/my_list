import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/auth/RegisterPage'
import { CalendarPage } from './features/calendar/CalendarPage'
import { TasksPage } from './features/tasks/TasksPage'
import { WorkspacePage } from './features/workspace/WorkspacePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { AppShell } from './layout/AppShell'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { FullPageSpinner } from './components/ui/Spinner'

// Charts pull in Recharts; keep that weight out of the main bundle.
const DashboardPage = lazy(() =>
  import('./features/stats/DashboardPage').then((module) => ({ default: module.DashboardPage })),
)

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route index element={<WorkspacePage />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route
            path="dashboard"
            element={
              <Suspense fallback={<FullPageSpinner />}>
                <DashboardPage />
              </Suspense>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
