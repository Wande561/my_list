import { Link, NavLink, Outlet } from 'react-router-dom'
import { BarChart3, CheckCircle2, Inbox, LogOut } from 'lucide-react'
import { CategorySidebar } from '../features/categories/CategorySidebar'
import { useAuth } from '../features/auth/AuthProvider'
import { ThemeToggle } from '../features/theme/ThemeToggle'
import { cn } from '../lib/cn'

export function AppShell() {
  const { logout } = useAuth()

  const mobileNav = (active: boolean) =>
    cn(
      'flex size-8 items-center justify-center rounded-full transition-colors',
      active
        ? 'bg-brand-soft text-brand-soft-fg'
        : 'text-muted hover:bg-surface-muted hover:text-fg',
    )

  return (
    <div className="flex min-h-screen bg-canvas text-fg">
      <CategorySidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Small screens get a compact bar since the sidebar is hidden. */}
        <div className="flex items-center justify-between border-b border-line bg-canvas px-3 py-2.5 lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-brand-500 text-[#180f04]">
              <CheckCircle2 className="size-4" strokeWidth={2.5} />
            </span>
            <span className="text-sm font-semibold tracking-tight">My List</span>
          </Link>
          <div className="flex items-center gap-1">
            <NavLink to="/" end aria-label="Tasks" className={({ isActive }) => mobileNav(isActive)}>
              <Inbox className="size-4" />
            </NavLink>
            <NavLink
              to="/dashboard"
              aria-label="Dashboard"
              className={({ isActive }) => mobileNav(isActive)}
            >
              <BarChart3 className="size-4" />
            </NavLink>
            <ThemeToggle placement="bottom" />
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-fg"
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
