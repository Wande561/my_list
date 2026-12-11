import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { ArrowRight, CalendarDays, Check, Folder, Inbox, Plus, Search, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/api'
import { Button } from '../../components/ui/Button'
import { Dropdown, type DropdownOption } from '../../components/ui/Dropdown'
import { Field, Input } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { useAuth } from '../auth/AuthProvider'
import { createCategory, fetchCategories } from '../categories/api'
import { PALETTE } from '../categories/palette'
import { fetchTasks, changeTaskStatus, createTask, updateTask } from '../tasks/api'
import { PRIORITY_LABELS } from '../tasks/types'
import { TaskFormDialog } from '../tasks/TaskFormDialog'
import { parseQuickAdd } from '../../lib/quickAdd'
import { NotificationBell } from '../notifications/NotificationBell'
import type { Task, TaskPayload, TaskPriority, TaskStatus } from '../tasks/types'

const STATUS_FILTERS: { value: 'ALL' | TaskStatus; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Done' },
]

const PRIORITY_OPTIONS: DropdownOption<TaskPriority | ''>[] = [
  { value: '', label: 'Any priority' },
  { value: 'HIGH', label: 'High', color: '#e5a54b' },
  { value: 'MEDIUM', label: 'Medium', color: '#f59e0b' },
  { value: 'LOW', label: 'Low', color: '#94a3b8' },
]

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'dueDate:asc', label: 'Due date' },
  { value: 'priority:desc', label: 'Priority' },
]

const PRIORITY_RANK: Record<TaskPriority, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 }

function tint(hex: string, alpha: number) {
  const normalized = hex.replace('#', '')
  if (normalized.length !== 6) return `rgba(148, 163, 184, ${alpha})`
  const value = Number.parseInt(normalized, 16)
  const r = (value >> 16) & 255
  const g = (value >> 8) & 255
  const b = value & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function TaskCheckbox({
  task,
  onToggle,
  className,
}: {
  task: Task
  onToggle: (task: Task) => void
  className?: string
}) {
  const completed = task.status === 'COMPLETED'
  return (
    <button
      type="button"
      onClick={() => onToggle(task)}
      aria-label={completed ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
      aria-pressed={completed}
      className={cn(
        'flex size-4.5 shrink-0 items-center justify-center rounded-[5px] border transition-colors',
        completed
          ? 'border-gold bg-gold text-canvas'
          : 'border-fg/25 hover:border-gold hover:bg-gold-soft',
        className,
      )}
    >
      {completed && <Check className="size-3" strokeWidth={3} />}
    </button>
  )
}

export function WorkspacePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [status, setStatus] = useState<'ALL' | TaskStatus>('ALL')
  const [priority, setPriority] = useState<TaskPriority | ''>('')
  const [sort, setSort] = useState('createdAt:desc')

  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | undefined>(undefined)

  const [addingList, setAddingList] = useState(false)
  const [listName, setListName] = useState('')
  const [listColor, setListColor] = useState(PALETTE[0])
  const [quickAdd, setQuickAdd] = useState('')

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'workspace'],
    queryFn: () =>
      fetchTasks(
        {
          search: '',
          status: '',
          priority: '',
          categoryId: '',
          sort: 'createdAt',
          direction: 'desc',
          page: 0,
        },
        100,
      ),
  })

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: fetchCategories })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
    queryClient.invalidateQueries({ queryKey: ['stats'] })
  }

  const toggle = useMutation({
    mutationFn: (task: Task) =>
      changeTaskStatus(task.id, task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED'),
    onSuccess: invalidate,
    onError: (error) => toast.error(errorMessage(error)),
  })

  const save = useMutation({
    mutationFn: (input: { id?: string; payload: TaskPayload }) =>
      input.id ? updateTask(input.id, input.payload) : createTask(input.payload),
    onSuccess: (_task, input) => {
      invalidate()
      setFormOpen(false)
      setEditingTask(undefined)
      toast.success(input.id ? 'Task updated' : 'Task created')
    },
  })

  const quickCreate = useMutation({
    mutationFn: (payload: TaskPayload) => createTask(payload),
    onSuccess: () => {
      invalidate()
      setQuickAdd('')
      toast.success('Task added')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const createList = useMutation({
    mutationFn: createCategory,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setAddingList(false)
      setListName('')
      toast.success(`List "${created.name}" added`)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const tasks = tasksQuery.data?.content ?? []
  const categories = categoriesQuery.data ?? []

  const visible = useMemo(() => {
    const filtered = tasks.filter((task) => {
      const statusOk =
        status === 'ALL' ? task.status !== 'COMPLETED' : task.status === status
      const priorityOk = !priority || task.priority === priority
      return statusOk && priorityOk
    })

    const sorted = [...filtered]
    if (sort === 'dueDate:asc') {
      sorted.sort((a, b) => (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31'))
    } else if (sort === 'priority:desc') {
      sorted.sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority])
    } else {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }
    return sorted
  }, [tasks, status, priority, sort])

  const today = format(new Date(), 'yyyy-MM-dd')
  const todayTasks = visible.filter((task) => task.dueDate === today)
  const upcomingTasks = visible
    .filter((task) => task.dueDate && task.dueDate > today)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
    .slice(0, 5)

  const grouped = new Map<string, Task[]>()
  for (const task of visible) {
    if (!task.categoryId) continue
    const list = grouped.get(task.categoryId) ?? []
    list.push(task)
    grouped.set(task.categoryId, list)
  }

  const cards = categories.map((category) => ({
    ...category,
    tasks: grouped.get(category.id) ?? [],
  }))

  const uncategorised = visible.filter((task) => !task.categoryId)

  const parsedQuickAdd = parseQuickAdd(quickAdd, categories)
  const quickPreview = [
    parsedQuickAdd.dueDate ? format(parseISO(parsedQuickAdd.dueDate), 'd MMM') : null,
    parsedQuickAdd.priority ? PRIORITY_LABELS[parsedQuickAdd.priority] : null,
    parsedQuickAdd.categoryId
      ? categories.find((category) => category.id === parsedQuickAdd.categoryId)?.name
      : null,
  ]
    .filter(Boolean)
    .join(' · ')

  function onQuickAdd(event: FormEvent) {
    event.preventDefault()
    if (!parsedQuickAdd.title) return

    quickCreate.mutate({
      title: parsedQuickAdd.title,
      description: null,
      status: 'PENDING',
      priority: parsedQuickAdd.priority ?? 'MEDIUM',
      recurrence: 'NONE',
      dueDate: parsedQuickAdd.dueDate ?? null,
      remindAt: null,
      categoryId: parsedQuickAdd.categoryId ?? null,
      parentId: null,
    })
  }

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = user?.displayName.split(' ')[0] ?? 'there'

  function openCreate() {
    save.reset()
    setEditingTask(undefined)
    setFormOpen(true)
  }

  function openEdit(task: Task) {
    save.reset()
    setEditingTask(task)
    setFormOpen(true)
  }

  function onCreateList(event: FormEvent) {
    event.preventDefault()
    if (!listName.trim()) return
    createList.mutate({ name: listName.trim(), color: listColor })
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">
            {format(new Date(), 'EEE, d MMM')}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            {greeting}, <span className="font-serif text-gold italic">{firstName}</span>.
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">Here's what's on your list.</p>
        </div>

        <div className="flex items-center gap-2">
          <NotificationBell />
          <button
            type="button"
            onClick={() => navigate('/tasks')}
            aria-label="Search tasks"
            className="flex size-10 items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-surface-muted hover:text-fg"
          >
            <Search className="size-4" />
          </button>
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            New task
          </Button>
        </div>
      </div>

      <form
        onSubmit={onQuickAdd}
        className="mt-6 flex items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2 transition-colors focus-within:border-gold/50"
      >
        <Zap className="size-4 shrink-0 text-gold" />
        <input
          value={quickAdd}
          onChange={(event) => setQuickAdd(event.target.value)}
          placeholder="Quick add — Pay rent tomorrow !high #Personal"
          aria-label="Quick add task"
          maxLength={200}
          className="h-8 min-w-0 flex-1 bg-transparent text-sm text-fg placeholder:text-muted/60 focus:outline-none"
        />
        {quickPreview && (
          <span className="hidden shrink-0 text-[11px] font-medium text-gold sm:inline">
            {quickPreview}
          </span>
        )}
        <button
          type="submit"
          disabled={!parsedQuickAdd.title || quickCreate.isPending}
          className="h-8 shrink-0 rounded-full bg-gold px-3 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          Add
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full border border-line bg-surface/60 p-1">
          {STATUS_FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setStatus(option.value)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors',
                status === option.value
                  ? 'bg-gold font-semibold text-canvas'
                  : 'text-muted hover:text-fg',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Dropdown
            tone="warm"
            value={priority}
            options={PRIORITY_OPTIONS}
            onChange={setPriority}
            label="Filter by priority"
            className="w-[148px]"
            menuWidth={184}
          />
          <Dropdown
            tone="warm"
            value={sort}
            options={SORT_OPTIONS}
            onChange={setSort}
            label="Sort tasks"
            className="w-[156px]"
            menuWidth={184}
          />
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((category) => (
          <div
            key={category.id}
            className="flex min-h-[196px] flex-col rounded-2xl border p-4"
            style={{
              backgroundColor: tint(category.color, 0.09),
              borderColor: tint(category.color, 0.2),
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: tint(category.color, 0.16),
                    color: category.color,
                  }}
                >
                  <Folder className="size-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-fg">{category.name}</p>
                  <p className="text-xs text-muted">
                    {category.tasks.length} {category.tasks.length === 1 ? 'task' : 'tasks'}
                  </p>
                </div>
              </div>

              <Link
                to={`/tasks?category=${category.id}`}
                aria-label={`Open ${category.name}`}
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-fg"
              >
                <ArrowRight className="size-4" />
              </Link>
            </div>

            <div
              className="my-3 border-t"
              style={{ borderColor: tint(category.color, 0.18) }}
            />

            <ul className="space-y-2.5">
              {category.tasks.slice(0, 3).map((task) => (
                <li key={task.id} className="flex items-center gap-2.5">
                  <TaskCheckbox task={task} onToggle={(value) => toggle.mutate(value)} />
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    title={task.title}
                    className={cn(
                      'min-w-0 flex-1 truncate text-left text-sm text-fg',
                      task.status === 'COMPLETED' && 'text-muted line-through',
                    )}
                  >
                    {task.title}
                  </button>
                </li>
              ))}
              {category.tasks.length === 0 && (
                <li className="text-xs text-muted">Nothing here yet.</li>
              )}
            </ul>
          </div>
        ))}

        {uncategorised.length > 0 && (
          <div
            className="flex min-h-[196px] flex-col rounded-2xl border border-line bg-surface p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-muted">
                  <Inbox className="size-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-fg">Inbox</p>
                  <p className="text-xs text-muted">
                    {uncategorised.length} {uncategorised.length === 1 ? 'task' : 'tasks'}
                  </p>
                </div>
              </div>
              <Link
                to="/tasks"
                aria-label="Open inbox"
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-fg"
              >
                <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="my-3 border-t border-line" />

            <ul className="space-y-2.5">
              {uncategorised.slice(0, 3).map((task) => (
                <li key={task.id} className="flex items-center gap-2.5">
                  <TaskCheckbox task={task} onToggle={(value) => toggle.mutate(value)} />
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    title={task.title}
                    className={cn(
                      'min-w-0 flex-1 truncate text-left text-sm text-fg',
                      task.status === 'COMPLETED' && 'text-muted line-through',
                    )}
                  >
                    {task.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          onClick={() => setAddingList(true)}
          className="flex min-h-[196px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-muted transition-colors hover:border-gold/40 hover:bg-gold-soft/30 hover:text-gold"
        >
          <Plus className="size-5" />
          <span className="text-sm font-medium">Add list</span>
        </button>
      </div>

      <div className="mt-10 grid gap-8 border-t border-line pt-8 lg:grid-cols-2 lg:gap-0">
        <section className="min-w-0 lg:pr-10">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold tracking-tight text-fg">Today</h2>
            <span className="flex size-6 items-center justify-center rounded-full bg-gold-soft text-[11px] font-semibold text-gold">
              {todayTasks.length}
            </span>
          </div>

          {todayTasks.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Nothing due today.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {todayTasks.map((task) => (
                <li key={task.id} className="flex items-center gap-3 py-3">
                  <TaskCheckbox task={task} onToggle={(value) => toggle.mutate(value)} />
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    title={task.title}
                    className={cn(
                      'min-w-0 flex-1 truncate text-left text-sm text-fg',
                      task.status === 'COMPLETED' && 'text-muted line-through',
                    )}
                  >
                    {task.title}
                  </button>
                  {task.categoryName && (
                    <span
                      className="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: tint(task.categoryColor ?? '#94a3b8', 0.14),
                        color: task.categoryColor ?? '#94a3b8',
                      }}
                    >
                      {task.categoryName}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="min-w-0 border-t border-line pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
          <h2 className="text-lg font-semibold tracking-tight text-fg">Upcoming</h2>

          {upcomingTasks.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No upcoming deadlines.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {upcomingTasks.map((task) => (
                <li key={task.id} className="flex items-center gap-3 py-3">
                  <CalendarDays className="size-4 shrink-0 text-muted" />
                  <span className="w-14 shrink-0 text-xs text-muted">
                    {task.dueDate ? format(parseISO(task.dueDate), 'd MMM') : '—'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    title={task.title}
                    className="min-w-0 flex-1 truncate text-left text-sm text-fg"
                  >
                    {task.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {formOpen && (
        <TaskFormDialog
          task={editingTask}
          categories={categories}
          pending={save.isPending}
          error={save.error ? errorMessage(save.error) : null}
          onClose={() => {
            save.reset()
            setFormOpen(false)
            setEditingTask(undefined)
          }}
          onSubmit={(payload) => save.mutate({ id: editingTask?.id, payload })}
        />
      )}

      <Modal
        open={addingList}
        title="New list"
        description="Group related tasks together."
        onClose={() => setAddingList(false)}
        footer={
          <>
            <Button variant="ghost" type="button" onClick={() => setAddingList(false)}>
              Cancel
            </Button>
            <Button type="submit" form="new-list-form" disabled={createList.isPending || !listName.trim()}>
              {createList.isPending ? 'Adding…' : 'Add list'}
            </Button>
          </>
        }
      >
        <form id="new-list-form" onSubmit={onCreateList} className="space-y-4">
          <Field label="Name" htmlFor="new-list-name">
            <Input
              id="new-list-name"
              autoFocus
              required
              maxLength={60}
              value={listName}
              onChange={(event) => setListName(event.target.value)}
              placeholder="e.g. Side project"
            />
          </Field>
          <div>
            <p className="text-xs font-medium text-muted">Colour</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PALETTE.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setListColor(swatch)}
                  aria-label={`Use colour ${swatch}`}
                  className={cn(
                    'size-6 rounded-full transition-transform',
                    listColor === swatch
                      ? 'ring-2 ring-fg/40 ring-offset-2 ring-offset-surface'
                      : 'hover:scale-110',
                  )}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>
          {createList.error && (
            <p className="text-xs text-red-500" role="alert">
              {errorMessage(createList.error)}
            </p>
          )}
        </form>
      </Modal>
    </div>
  )
}
