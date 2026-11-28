import { Link, Outlet } from 'react-router-dom'
import { CheckCircle2, LogOut } from 'lucide-react'
import { CategorySidebar } from '../features/categories/CategorySidebar'
import { useAuth } from '../features/auth/AuthProvider'
import { ThemeToggle } from '../features/theme/ThemeToggle'

export function AppShell() {
  const { logout } = useAuth()

  return (
    <div className="flex min-h-screen bg-canvas text-fg">
      <CategorySidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Small screens get a compact bar since the sidebar is hidden. */}
        <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 md:hidden">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-brand-600 text-white">
              <CheckCircle2 className="size-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight">My List</span>
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle placement="bottom" />
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-muted hover:bg-surface-muted hover:text-fg"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>

        <Outlet />
      </div>
    </div>
  )
}
