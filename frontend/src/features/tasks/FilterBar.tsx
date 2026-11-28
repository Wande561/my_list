import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '../../lib/cn'
import type {
  Category,
  SortDirection,
  SortField,
  TaskFilters,
  TaskPriority,
  TaskStatus,
} from './types'

type Props = {
  filters: TaskFilters
  categories: Category[]
  onChange: (patch: Partial<TaskFilters>) => void
  onClear: () => void
}

const statusOptions: { value: TaskStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Done' },
]

const sortOptions: { value: string; label: string; sort: SortField; direction: SortDirection }[] = [
  { value: 'createdAt:desc', label: 'Newest first', sort: 'createdAt', direction: 'desc' },
  { value: 'createdAt:asc', label: 'Oldest first', sort: 'createdAt', direction: 'asc' },
  { value: 'dueDate:asc', label: 'Due date', sort: 'dueDate', direction: 'asc' },
  { value: 'priority:desc', label: 'Priority', sort: 'priority', direction: 'desc' },
  { value: 'title:asc', label: 'Title A–Z', sort: 'title', direction: 'asc' },
]

export function FilterBar({ filters, categories, onChange, onClear }: Props) {
  const [search, setSearch] = useState(filters.search)

  // Keep the input in sync when filters are reset from elsewhere.
  useEffect(() => {
    setSearch(filters.search)
  }, [filters.search])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== filters.search) onChange({ search })
    }, 300)
    return () => clearTimeout(timer)
  }, [search, filters.search, onChange])

  const activeSort =
    sortOptions.find(
      (option) => option.sort === filters.sort && option.direction === filters.direction,
    )?.value ?? 'createdAt:desc'

  const hasFilters =
    Boolean(filters.search) ||
    Boolean(filters.status) ||
    Boolean(filters.priority) ||
    Boolean(filters.categoryId)

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tasks…"
            aria-label="Search tasks"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-9 pl-9 text-sm shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(event) => onChange({ priority: event.target.value as TaskPriority | '' })}
            className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 pr-8 text-sm text-slate-700 shadow-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
          >
            <option value="">Any priority</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            aria-label="Filter by category"
            value={filters.categoryId}
            onChange={(event) => onChange({ categoryId: event.target.value })}
            className="h-10 max-w-36 rounded-xl border border-slate-200 bg-white px-2.5 pr-8 text-sm text-slate-700 shadow-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none md:hidden"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort tasks"
            value={activeSort}
            onChange={(event) => {
              const option = sortOptions.find((item) => item.value === event.target.value)
              if (option) onChange({ sort: option.sort, direction: option.direction })
            }}
            className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 pr-8 text-sm text-slate-700 shadow-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {statusOptions.map((option) => (
          <button
            key={option.label}
            type="button"
            onClick={() => onChange({ status: option.value })}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition-colors',
              filters.status === option.value
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 ring-inset hover:bg-slate-100',
            )}
          >
            {option.label}
          </button>
        ))}

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('')
              onClear()
            }}
            className="ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="size-3" />
            Clear filters
          </button>
        )}
      </div>
    </div>
  )
}
