import { Link, NavLink, Outlet } from 'react-router-dom'
import { CalendarDays, ChartColumn, LayoutGrid, ListChecks, LogOut, Target } from 'lucide-react'
import { CategorySidebar } from '../features/categories/CategorySidebar'
import { CommandPalette } from '../features/command/CommandPalette'
import { useAuth } from '../features/auth/AuthProvider'
import { ThemeToggle } from '../features/theme/ThemeToggle'
import { cn } from '../lib/cn'

export function AppShell() {
  const { logout } = useAuth()

  const mobileNav = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex size-8 items-center justify-center rounded-full transition-colors',
      isActive
        ? 'bg-gold-soft text-gold'
        : 'text-muted hover:bg-surface-muted hover:text-fg',
    )

  return (
    <div className="flex min-h-screen bg-canvas text-fg">
      <CategorySidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Small screens get a compact bar since the sidebar is hidden. */}
        <div className="flex items-center justify-between border-b border-line bg-canvas px-3 py-2.5 lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-full border-2 border-gold/70 text-gold">
              <Target className="size-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight">My List</span>
          </Link>
          <div className="flex items-center gap-0.5">
            <NavLink to="/" end aria-label="Workspace" className={mobileNav}>
              <LayoutGrid className="size-4" />
            </NavLink>
            <NavLink to="/tasks" aria-label="Tasks" className={mobileNav}>
              <ListChecks className="size-4" />
            </NavLink>
            <NavLink to="/calendar" aria-label="Calendar" className={mobileNav}>
              <CalendarDays className="size-4" />
            </NavLink>
            <NavLink to="/dashboard" aria-label="Dashboard" className={mobileNav}>
              <ChartColumn className="size-4" />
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
        <CommandPalette />
      </div>
    </div>
  )
}
