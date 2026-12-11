import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarDays,
  ChartColumn,
  Download,
  Check,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  ListChecks,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Plus,
  Sun,
  Target,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/api'
import { Button } from '../../components/ui/Button'
import { Field, Input } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { useAuth } from '../auth/AuthProvider'
import { useTheme, type Theme } from '../theme/ThemeProvider'
import { downloadExport } from '../export/api'
import { createCategory, deleteCategory, fetchCategories, updateCategory } from './api'
import { PALETTE } from './palette'
import type { Category } from '../tasks/types'

const THEME_OPTIONS: { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
    isActive
      ? 'bg-gold-soft text-gold'
      : 'text-muted hover:bg-surface-muted hover:text-fg',
  )

function UserMenu() {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  async function onExport() {
    try {
      await downloadExport()
      toast.success('Export downloaded')
    } catch (error) {
      toast.error(errorMessage(error))
    }
    setOpen(false)
  }

  const initials =
    user?.displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') ?? '?'

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-muted"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-bold text-canvas">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-fg">{user?.displayName}</p>
          <p className="truncate text-xs text-muted">{user?.email}</p>
        </div>
        {open ? (
          <ChevronDown className="size-4 shrink-0 text-muted" />
        ) : (
          <ChevronUp className="size-4 shrink-0 text-muted" />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 bottom-full left-0 z-30 mb-2 rounded-xl border border-line bg-surface p-1 shadow-xl"
        >
          <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold tracking-[0.16em] text-muted/70 uppercase">
            Theme
          </p>
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={theme === option.value}
                onClick={() => setTheme(option.value)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                  theme === option.value
                    ? 'bg-gold-soft text-gold'
                    : 'text-muted hover:bg-surface-muted hover:text-fg',
                )}
              >
                <Icon className="size-3.5" />
                {option.label}
                {theme === option.value && <Check className="ml-auto size-3.5" />}
              </button>
            )
          })}

          <div className="my-1 border-t border-line" />

          <button
            type="button"
            onClick={onExport}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-muted transition-colors hover:bg-surface-muted hover:text-fg"
          >
            <Download className="size-3.5" />
            Export data
          </button>

          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
          >
            <LogOut className="size-3.5" />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export function CategorySidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const queryClient = useQueryClient()

  const onTasksPage = location.pathname.startsWith('/tasks')
  const activeCategoryId = onTasksPage ? (params.get('category') ?? '') : ''

  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [color, setColor] = useState(PALETTE[0])
  const [editing, setEditing] = useState<Category | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState(PALETTE[0])

  const categories = useQuery({ queryKey: ['categories'], queryFn: fetchCategories })

  const create = useMutation({
    mutationFn: createCategory,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setName('')
      setAdding(false)
      navigate(`/tasks?category=${created.id}`)
      toast.success(`List "${created.name}" added`)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const update = useMutation({
    mutationFn: (input: { id: string; name: string; color: string }) =>
      updateCategory(input.id, { name: input.name, color: input.color }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      setEditing(null)
      toast.success('List updated')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const remove = useMutation({
    mutationFn: deleteCategory,
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      if (activeCategoryId === id) navigate('/tasks')
      toast.success('List deleted')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  function onCreate(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    create.mutate({ name: name.trim(), color })
  }

  function startEditing(category: Category) {
    setEditing(category)
    setEditName(category.name)
    setEditColor(category.color)
  }

  function onRename(event: FormEvent) {
    event.preventDefault()
    if (!editing || !editName.trim()) return
    update.mutate({ id: editing.id, name: editName.trim(), color: editColor })
  }

  function onDelete(category: Category) {
    if (window.confirm(`Delete "${category.name}"? Its tasks are kept and become uncategorised.`)) {
      remove.mutate(category.id)
    }
  }

  return (
    <aside className="hidden w-[280px] shrink-0 flex-col border-r border-line bg-canvas lg:sticky lg:top-0 lg:flex lg:h-screen">
      <div className="flex h-full flex-col overflow-y-auto px-4 py-5">
        <Link to="/" className="flex items-center gap-3 px-2.5">
          <span className="flex size-9 items-center justify-center rounded-full border-2 border-gold/70 text-gold">
            <Target className="size-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-fg">My List</span>
        </Link>

        <nav className="mt-7 space-y-1">
          <NavLink to="/" end className={navClass}>
            <LayoutGrid className="size-4" />
            Workspace
          </NavLink>
          <NavLink to="/tasks" className={navClass}>
            <ListChecks className="size-4" />
            Tasks
          </NavLink>
          <NavLink to="/calendar" className={navClass}>
            <CalendarDays className="size-4" />
            Calendar
          </NavLink>
          <NavLink to="/dashboard" className={navClass}>
            <ChartColumn className="size-4" />
            Dashboard
          </NavLink>
        </nav>

        <div className="mt-7 border-t border-line pt-5">
          <div className="flex items-center justify-between px-2.5 pb-2">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-muted/70 uppercase">
              Categories
            </p>
            <button
              type="button"
              onClick={() => setAdding((value) => !value)}
              className="flex size-6 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-fg"
              aria-label="New list"
            >
              <Plus className="size-3.5" />
            </button>
          </div>

          {adding && (
            <form
              onSubmit={onCreate}
              className="mb-2 space-y-2 rounded-xl border border-line bg-surface p-2.5"
            >
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="List name"
                maxLength={60}
                className="h-8 w-full rounded-lg border border-line bg-surface px-2.5 text-xs text-fg placeholder:text-muted/60 focus:border-gold/50 focus:ring-2 focus:ring-gold/20 focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5 px-0.5">
                {PALETTE.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    aria-label={`Use colour ${swatch}`}
                    className={cn(
                      'size-4 rounded-full transition-transform',
                      color === swatch
                        ? 'ring-2 ring-fg/40 ring-offset-2 ring-offset-surface'
                        : 'hover:scale-110',
                    )}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={create.isPending || !name.trim()}
                className="h-7 w-full rounded-lg bg-gold text-xs font-semibold text-canvas transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {create.isPending ? 'Adding…' : 'Add list'}
              </button>
            </form>
          )}

          {categories.isPending ? (
            <div className="space-y-1.5 px-2.5 py-2">
              {[0, 1, 2].map((row) => (
                <div key={row} className="h-5 animate-pulse rounded bg-surface-muted" />
              ))}
            </div>
          ) : (
            <ul className="space-y-0.5">
              {(categories.data ?? []).map((category) => (
                <li key={category.id} className="group flex items-center">
                  <button
                    type="button"
                    onClick={() => navigate(`/tasks?category=${category.id}`)}
                    className={cn(
                      'flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
                      activeCategoryId === category.id
                        ? 'bg-surface-muted font-medium text-fg'
                        : 'text-muted hover:bg-surface-muted hover:text-fg',
                    )}
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="truncate">{category.name}</span>
                  </button>

                  <div className="flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() => startEditing(category)}
                      aria-label={`Edit ${category.name}`}
                      className="flex size-6 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-fg"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(category)}
                      aria-label={`Delete ${category.name}`}
                      className="mr-1 flex size-6 items-center justify-center rounded-full text-muted hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-auto border-t border-line pt-4">
          <UserMenu />
        </div>
      </div>

      <Modal
        open={Boolean(editing)}
        title="Edit list"
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" disabled={update.isPending || !editName.trim()}>
              {update.isPending ? 'Saving…' : 'Save'}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={onRename} className="space-y-4">
          <Field label="Name" htmlFor="category-name">
            <Input
              id="category-name"
              autoFocus
              required
              maxLength={60}
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
            />
          </Field>
          <div>
            <p className="text-xs font-medium text-muted">Colour</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PALETTE.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setEditColor(swatch)}
                  aria-label={`Use colour ${swatch}`}
                  className={cn(
                    'size-6 rounded-full transition-transform',
                    editColor === swatch
                      ? 'ring-2 ring-fg/40 ring-offset-2 ring-offset-surface'
                      : 'hover:scale-110',
                  )}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </aside>
  )
}
