import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/api'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { fetchCategories } from '../categories/api'
import { changeTaskStatus, createTask, fetchTasks, updateTask } from '../tasks/api'
import { TaskFormDialog } from '../tasks/TaskFormDialog'
import type { Task, TaskPayload } from '../tasks/types'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function tint(hex: string, alpha: number) {
  const normalized = hex.replace('#', '')
  if (normalized.length !== 6) return `rgba(148, 163, 184, ${alpha})`
  const value = Number.parseInt(normalized, 16)
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`
}

export function CalendarPage() {
  const queryClient = useQueryClient()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | undefined>(undefined)
  const [formDate, setFormDate] = useState<string | undefined>(undefined)

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'calendar'],
    queryFn: () =>
      fetchTasks(
        {
          search: '',
          status: '',
          priority: '',
          categoryId: '',
          sort: 'dueDate',
          direction: 'asc',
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

  const tasks = tasksQuery.data?.content ?? []
  const categories = categoriesQuery.data ?? []

  const byDate = new Map<string, Task[]>()
  for (const task of tasks) {
    if (!task.dueDate) continue
    const list = byDate.get(task.dueDate) ?? []
    list.push(task)
    byDate.set(task.dueDate, list)
  }

  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd })
  const monthPrefix = format(month, 'yyyy-MM')
  const monthTaskCount = tasks.filter((task) => task.dueDate?.startsWith(monthPrefix)).length

  const dayTasks = selectedDay ? (byDate.get(selectedDay) ?? []) : []

  function openCreate(dueDate?: string) {
    save.reset()
    setEditingTask(undefined)
    setFormDate(dueDate)
    setFormOpen(true)
  }

  function openEdit(task: Task) {
    save.reset()
    setEditingTask(task)
    setFormDate(undefined)
    setFormOpen(true)
    setSelectedDay(null)
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-[0.16em] uppercase text-fg sm:text-2xl md:text-3xl">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-muted">
            {format(month, 'MMMM yyyy')} · {monthTaskCount}{' '}
            {monthTaskCount === 1 ? 'task' : 'tasks'} due
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1">
            <button
              type="button"
              onClick={() => setMonth((current) => subMonths(current, 1))}
              aria-label="Previous month"
              className="flex size-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-fg"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setMonth(startOfMonth(new Date()))}
              className="rounded-full px-3 py-1 text-xs font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-fg"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setMonth((current) => addMonths(current, 1))}
              aria-label="Next month"
              className="flex size-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-fg"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <Button onClick={() => openCreate(undefined)}>
            <Plus className="size-4" />
            New task
          </Button>
        </div>
      </header>

      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="grid grid-cols-7 border-b border-line bg-surface-muted/40">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="px-2 py-2 text-center text-[10px] font-semibold tracking-[0.12em] text-muted uppercase"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd')
            const dayItems = byDate.get(key) ?? []
            const inMonth = isSameMonth(day, month)
            const isToday = isSameDay(day, new Date())

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDay(key)}
                aria-label={`Tasks on ${format(day, 'd MMMM yyyy')}`}
                className={cn(
                  'flex min-h-[84px] flex-col gap-1 border-r border-b border-line p-1.5 text-left align-top transition-colors last:border-r-0 hover:bg-surface-muted/60 sm:min-h-[112px] sm:p-2',
                  !inMonth && 'bg-canvas/40 text-muted/50',
                )}
              >
                <span
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full text-xs tabular-nums',
                    isToday && 'bg-gold font-semibold text-canvas',
                    !inMonth && 'text-muted/50',
                  )}
                >
                  {format(day, 'd')}
                </span>

                <div className="hidden min-w-0 flex-col gap-1 sm:flex">
                  {dayItems.slice(0, 3).map((task) => (
                    <span
                      key={task.id}
                      className={cn(
                        'truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                        task.status === 'COMPLETED' && 'line-through opacity-60',
                      )}
                      style={{
                        backgroundColor: tint(task.categoryColor ?? '#a8a29e', 0.14),
                        color: task.categoryColor ?? 'var(--muted)',
                      }}
                    >
                      {task.title}
                    </span>
                  ))}
                  {dayItems.length > 3 && (
                    <span className="px-1 text-[10px] text-muted">+{dayItems.length - 3} more</span>
                  )}
                </div>

                {dayItems.length > 0 && (
                  <div className="flex gap-1 sm:hidden">
                    {dayItems.slice(0, 3).map((task) => (
                      <span
                        key={task.id}
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: task.categoryColor ?? '#a8a29e' }}
                      />
                    ))}
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <Modal
        open={Boolean(selectedDay)}
        title={selectedDay ? format(parseISO(selectedDay), 'EEEE d MMMM') : ''}
        description={
          selectedDay
            ? `${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'} due`
            : undefined
        }
        onClose={() => setSelectedDay(null)}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setSelectedDay(null)}>
              Close
            </Button>
            <Button type="button" onClick={() => selectedDay && openCreate(selectedDay)}>
              <Plus className="size-4" />
              Add task
            </Button>
          </>
        }
      >
        {dayTasks.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">Nothing due on this day.</p>
        ) : (
          <ul className="divide-y divide-line">
            {dayTasks.map((task) => {
              const completed = task.status === 'COMPLETED'
              return (
                <li key={task.id} className="flex items-center gap-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggle.mutate(task)}
                    aria-label={completed ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
                    aria-pressed={completed}
                    className={cn(
                      'flex size-4.5 shrink-0 items-center justify-center rounded-[5px] border transition-colors',
                      completed
                        ? 'border-gold bg-gold text-canvas'
                        : 'border-fg/25 hover:border-gold hover:bg-gold-soft',
                    )}
                  >
                    {completed && <Check className="size-3" strokeWidth={3} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    className={cn(
                      'min-w-0 flex-1 truncate text-left text-sm text-fg',
                      completed && 'text-muted line-through',
                    )}
                  >
                    {task.title}
                  </button>

                  {task.categoryName && (
                    <span
                      className="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: tint(task.categoryColor ?? '#a8a29e', 0.14),
                        color: task.categoryColor ?? 'var(--muted)',
                      }}
                    >
                      {task.categoryName}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {selectedDay && (
          <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted">
            <CalendarDays className="size-3.5" />
            Showing tasks with this due date.
          </p>
        )}
      </Modal>

      {formOpen && (
        <TaskFormDialog
          task={editingTask}
          categories={categories}
          defaultDueDate={formDate}
          defaultCategoryId={undefined}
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
    </div>
  )
}
