import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Dropdown, type DropdownOption } from '../../components/ui/Dropdown'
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
  { value: 'position:asc', label: 'Manual order', sort: 'position', direction: 'asc' },
]

const priorityOptions: DropdownOption<TaskPriority | ''>[] = [
  { value: '', label: 'Any priority' },
  { value: 'HIGH', label: 'High', color: '#f97316' },
  { value: 'MEDIUM', label: 'Medium', color: '#f59e0b' },
  { value: 'LOW', label: 'Low', color: '#94a3b8' },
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

  const categoryOptions: DropdownOption<string>[] = [
    { value: '', label: 'All categories' },
    ...categories.map((category) => ({
      value: category.id,
      label: category.name,
      color: category.color,
    })),
  ]

  const hasFilters =
    Boolean(filters.search) ||
    Boolean(filters.status) ||
    Boolean(filters.priority) ||
    Boolean(filters.categoryId)

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <input
            id="task-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tasks…"
            aria-label="Search tasks"
            className="h-10 w-full rounded-full border border-line bg-surface pr-10 pl-10 text-sm text-fg transition-colors placeholder:text-muted/60 hover:border-brand-500/30 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted transition-colors hover:bg-surface-muted hover:text-fg"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md border border-line px-1.5 py-0.5 text-[10px] font-medium text-muted">
              /
            </kbd>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Dropdown
            value={filters.priority}
            options={priorityOptions}
            onChange={(priority) => onChange({ priority })}
            label="Filter by priority"
            className="w-[148px]"
            triggerClassName="rounded-full"
            menuWidth={184}
          />

          <Dropdown
            value={activeSort}
            options={sortOptions.map((option) => ({ value: option.value, label: option.label }))}
            onChange={(value) => {
              const option = sortOptions.find((item) => item.value === value)
              if (option) onChange({ sort: option.sort, direction: option.direction })
            }}
            label="Sort tasks"
            className="w-[152px]"
            triggerClassName="rounded-full"
            menuWidth={184}
          />

          <Dropdown
            value={filters.categoryId}
            options={categoryOptions}
            onChange={(categoryId) => onChange({ categoryId })}
            label="Filter by category"
            className="w-[168px] lg:hidden"
            triggerClassName="rounded-full"
            menuWidth={200}
          />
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
                ? 'bg-brand-soft text-brand-soft-fg ring-1 ring-brand-500/30 ring-inset'
                : 'bg-surface text-muted ring-1 ring-line ring-inset hover:bg-surface-muted hover:text-fg',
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
            className="ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-surface-muted hover:text-fg"
          >
            <X className="size-3" />
            Clear
          </button>
        )}
      </div>
    </div>
  )
}
