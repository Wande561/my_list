import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  Inbox,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/api'
import { createCategory, deleteCategory, fetchCategories } from '../categories/api'
import { useAuth } from '../auth/AuthProvider'
import type { Category } from '../tasks/types'

const PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#ec4899', '#84cc16']

export function CategorySidebar() {
  const { user, logout } = useAuth()
  const [params, setParams] = useSearchParams()
  const queryClient = useQueryClient()

  const activeCategoryId = params.get('category') ?? ''
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [color, setColor] = useState(PALETTE[0])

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
    setParams(next)
  }

  function onCreate(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    create.mutate({ name: name.trim(), color })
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

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
      <Link to="/" className="flex items-center gap-2 px-5 py-5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
          <CheckCircle2 className="size-4.5" />
        </span>
        <span className="font-semibold tracking-tight text-slate-900">My List</span>
      </Link>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        <div>
          <button
            type="button"
            onClick={() => selectCategory('')}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              activeCategoryId === ''
                ? 'bg-brand-50 text-brand-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            )}
          >
            <Inbox className="size-4" />
            All tasks
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between px-3 pb-1.5">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Categories
            </p>
            <button
              type="button"
              onClick={() => setAdding((value) => !value)}
              className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              aria-label="New category"
            >
              <Plus className="size-3.5" />
            </button>
          </div>

          {adding && (
            <form onSubmit={onCreate} className="mb-2 space-y-2 rounded-xl border border-slate-200 p-2.5">
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Category name"
                maxLength={60}
                className="h-8 w-full rounded-md border border-slate-200 px-2 text-xs focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {PALETTE.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    aria-label={`Use colour ${swatch}`}
                    className={cn(
                      'size-4 rounded-full transition-transform',
                      color === swatch ? 'ring-2 ring-slate-900/30 ring-offset-1' : 'hover:scale-110',
                    )}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={create.isPending || !name.trim()}
                className="h-7 w-full rounded-md bg-brand-600 text-xs font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
              >
                {create.isPending ? 'Adding…' : 'Add category'}
              </button>
            </form>
          )}

          {categories.isPending ? (
            <div className="space-y-1 px-3 py-2">
              {[0, 1, 2].map((row) => (
                <div key={row} className="h-5 animate-pulse rounded bg-slate-100" />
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
                      'flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors',
                      activeCategoryId === category.id
                        ? 'bg-brand-50 font-medium text-brand-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )}
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="truncate">{category.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(category)}
                    aria-label={`Delete ${category.name}`}
                    className="mr-1 rounded-md p-1 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </nav>

      <div className="flex items-center gap-2.5 border-t border-slate-200 px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-800">{user?.displayName}</p>
          <p className="truncate text-xs text-slate-500">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          aria-label="Sign out"
          title="Sign out"
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </aside>
  )
}
