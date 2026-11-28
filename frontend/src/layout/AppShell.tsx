import { Link, Outlet } from 'react-router-dom'
import { CheckCircle2, LogOut } from 'lucide-react'
import { CategorySidebar } from '../features/categories/CategorySidebar'
import { useAuth } from '../features/auth/AuthProvider'

export function AppShell() {
  const { logout } = useAuth()

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <CategorySidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Small screens get a compact bar since the sidebar is hidden. */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-brand-600 text-white">
              <CheckCircle2 className="size-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight">My List</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <LogOut className="size-4" />
          </button>
        </div>

        <Outlet />
      </div>
    </div>
  )
}
