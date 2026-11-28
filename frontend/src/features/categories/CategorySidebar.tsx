import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3, CheckCircle2, Inbox, LogOut, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/api'
import { Button } from '../../components/ui/Button'
import { Field, Input } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { ThemeToggle } from '../theme/ThemeToggle'
import { useAuth } from '../auth/AuthProvider'
import { createCategory, deleteCategory, fetchCategories, updateCategory } from './api'
import type { Category } from '../tasks/types'

const PALETTE = ['#f97316', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#ec4899', '#84cc16']

export function CategorySidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const queryClient = useQueryClient()

  const activeCategoryId = params.get('category') ?? ''
  const onDashboard = location.pathname.startsWith('/dashboard')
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
      selectCategory(created.id)
      toast.success(`Category "${created.name}" added`)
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
      toast.success('Category updated')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const remove = useMutation({
    mutationFn: deleteCategory,
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      if (activeCategoryId === id) selectCategory('')
      toast.success('Category deleted')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  function selectCategory(id: string) {
    const next = new URLSearchParams(params)
    if (id) next.set('category', id)
    else next.delete('category')
    next.delete('page')
    navigate({ pathname: '/', search: next.toString() })
  }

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

  const initials =
    user?.displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') ?? '?'

  const navItem = (active: boolean) =>
    cn(
      'flex w-full items-center gap-2.5 rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors',
      active
        ? 'bg-brand-soft text-brand-soft-fg'
        : 'text-muted hover:bg-surface-muted hover:text-fg',
    )

  return (
    <aside className="hidden w-[268px] shrink-0 p-3 md:sticky md:top-0 md:flex md:h-screen">
      <div className="flex w-full flex-col overflow-hidden rounded-3xl border border-line bg-surface">
        <Link to="/" className="flex items-center gap-2.5 px-5 py-5">
          <span className="flex size-9 items-center justify-center rounded-full bg-brand-500 text-[#180f04]">
            <CheckCircle2 className="size-5" strokeWidth={2.5} />
          </span>
          <span className="text-base font-semibold tracking-tight text-fg">My List</span>
        </Link>

        <nav className="flex-1 space-y-7 overflow-y-auto px-3 pb-4">
          <div className="space-y-1">
            <button type="button" onClick={() => selectCategory('')} className={navItem(activeCategoryId === '' && !onDashboard)}>
              <Inbox className="size-4" />
              Tasks
            </button>

            <Link to="/dashboard" className={navItem(onDashboard)}>
              <BarChart3 className="size-4" />
              Dashboard
            </Link>
          </div>

          <div>
            <div className="flex items-center justify-between px-3.5 pb-2">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-muted/70 uppercase">
                Categories
              </p>
              <button
                type="button"
                onClick={() => setAdding((value) => !value)}
                className="flex size-6 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-fg"
                aria-label="New category"
              >
                <Plus className="size-3.5" />
              </button>
            </div>

            {adding && (
              <form
                onSubmit={onCreate}
                className="mb-2 space-y-2 rounded-2xl border border-line bg-canvas/40 p-2.5"
              >
                <input
                  autoFocus
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Category name"
                  maxLength={60}
                  className="h-8 w-full rounded-full border border-line bg-surface px-3 text-xs text-fg placeholder:text-muted/60 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 px-1">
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
                  className="h-7 w-full rounded-full bg-brand-500 text-xs font-semibold text-[#180f04] transition-colors hover:bg-brand-400 disabled:opacity-50"
                >
                  {create.isPending ? 'Adding…' : 'Add category'}
                </button>
              </form>
            )}

            {categories.isPending ? (
              <div className="space-y-1.5 px-3.5 py-2">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="h-5 animate-pulse rounded-full bg-surface-muted" />
                ))}
              </div>
            ) : (
              <ul className="space-y-0.5">
                {(categories.data ?? []).map((category) => (
                  <li key={category.id} className="group flex items-center">
                    <button
                      type="button"
                      onClick={() => selectCategory(category.id)}
                      className={cn(
                        'flex min-w-0 flex-1 items-center gap-2.5 rounded-full px-3.5 py-2 text-sm transition-colors',
                        activeCategoryId === category.id && !onDashboard
                          ? 'bg-brand-soft font-medium text-brand-soft-fg'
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
        </nav>

        <div className="flex items-center gap-2.5 border-t border-line px-4 py-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-[#180f04]">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-fg">{user?.displayName}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <ThemeToggle />
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
            className="flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-fg"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>

      <Modal
        open={Boolean(editing)}
        title="Edit category"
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
