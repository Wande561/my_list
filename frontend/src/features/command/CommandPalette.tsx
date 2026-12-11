import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  CalendarDays,
  ChartColumn,
  LayoutGrid,
  ListChecks,
  Moon,
  Plus,
  Search,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '../../lib/cn'
import { fetchTasks } from '../tasks/api'
import { useTheme } from '../theme/ThemeProvider'

type Item = {
  id: string
  label: string
  hint?: string
  icon: LucideIcon
  run: () => void
}

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    function onOpenRequest() {
      setOpen(true)
    }

    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('mylist:command', onOpenRequest)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mylist:command', onOpenRequest)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setDebounced('')
    setActive(0)
    const timer = setTimeout(() => inputRef.current?.focus(), 30)
    return () => clearTimeout(timer)
  }, [open])

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 220)
    return () => clearTimeout(timer)
  }, [query])

  const results = useQuery({
    queryKey: ['palette', debounced],
    queryFn: () =>
      fetchTasks(
        {
          search: debounced,
          status: '',
          priority: '',
          categoryId: '',
          sort: 'createdAt',
          direction: 'desc',
          page: 0,
        },
        6,
      ),
    enabled: open && debounced.length >= 2,
  })

  function close() {
    setOpen(false)
  }

  function go(path: string) {
    close()
    navigate(path)
  }

  const actions: Item[] = [
    { id: 'new-task', label: 'New task', hint: 'n', icon: Plus, run: () => go('/tasks?new=1') },
    { id: 'workspace', label: 'Go to Workspace', icon: LayoutGrid, run: () => go('/') },
    { id: 'tasks', label: 'Go to Tasks', icon: ListChecks, run: () => go('/tasks') },
    { id: 'calendar', label: 'Go to Calendar', icon: CalendarDays, run: () => go('/calendar') },
    { id: 'dashboard', label: 'Go to Dashboard', icon: ChartColumn, run: () => go('/dashboard') },
    {
      id: 'theme',
      label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
      icon: theme === 'dark' ? Sun : Moon,
      run: () => {
        setTheme(theme === 'dark' ? 'light' : 'dark')
        close()
      },
    },
  ]

  const normalized = query.trim().toLowerCase()
  const filteredActions = normalized
    ? actions.filter((action) => action.label.toLowerCase().includes(normalized))
    : actions

  const taskItems: Item[] = (results.data?.content ?? []).map((task) => ({
    id: `task-${task.id}`,
    label: task.title,
    hint: task.categoryName ?? undefined,
    icon: ListChecks,
    run: () => go(`/tasks?search=${encodeURIComponent(task.title)}`),
  }))

  const items = [...filteredActions, ...taskItems]

  function onKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      close()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => (index + 1) % Math.max(items.length, 1))
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => (index - 1 + items.length) % Math.max(items.length, 1))
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      items[active]?.run()
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/50 p-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={close}
    >
      <div
        className="animate-panel w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <Search className="size-4 shrink-0 text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search tasks or jump to a page…"
            aria-label="Command palette"
            className="h-6 flex-1 bg-transparent text-sm text-fg placeholder:text-muted/60 focus:outline-none"
          />
          <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">esc</kbd>
        </div>

        <ul className="max-h-80 overflow-y-auto p-1.5">
          {items.length === 0 && (
            <li className="px-3 py-6 text-center text-xs text-muted">No matches</li>
          )}
          {items.map((item, index) => {
            const Icon = item.icon
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={item.run}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                    index === active ? 'bg-surface-muted text-fg' : 'text-muted',
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.hint && (
                    <span className="shrink-0 rounded bg-surface-muted px-1.5 py-0.5 text-[10px] text-muted">
                      {item.hint}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>

        <div className="flex items-center gap-3 border-t border-line px-3 py-2 text-[10px] text-muted">
          <span>↑↓ navigate</span>
          <span>↵ open</span>
          <span>esc close</span>
          <span className="ml-auto">⌘K / Ctrl K</span>
        </div>
      </div>
    </div>
  )
}
