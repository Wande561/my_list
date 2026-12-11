import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { Bell, Check, CheckCircle2, Pencil, Plus, Repeat, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../../components/ui/Button'
import { changeTaskStatus, createTask, deleteTask, fetchSubtasks } from './api'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/api'
import { formatDueDate } from '../../lib/date'
import { PRIORITY_LABELS, RECURRENCE_LABELS, STATUS_LABELS, type Task } from './types'

const priorityStyles = {
  HIGH: 'bg-red-50 text-red-700 ring-red-600/15 dark:bg-red-500/10 dark:text-red-300',
  MEDIUM: 'bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/10 dark:text-amber-300',
  LOW: 'bg-surface-muted text-muted ring-line',
} as const

const statusStyles = {
  PENDING: 'bg-surface-muted text-muted ring-line',
  IN_PROGRESS: 'bg-blue-50 text-blue-700 ring-blue-600/15 dark:bg-blue-500/10 dark:text-blue-300',
  COMPLETED:
    'bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-300',
} as const

type Props = {
  task: Task
  onClose: () => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onToggle: (task: Task) => void
}

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="text-xs font-medium tracking-wide text-muted uppercase">{label}</dt>
      <dd className="text-right text-sm text-fg">{children}</dd>
    </div>
  )
}

export function TaskDetailDrawer({ task, onClose, onEdit, onDelete, onToggle }: Props) {
  const queryClient = useQueryClient()
  const [newSubtask, setNewSubtask] = useState('')

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  const subtasks = useQuery({
    queryKey: ['subtasks', task.id],
    queryFn: () => fetchSubtasks(task.id),
    enabled: task.parentId === null,
  })

  const invalidateSubtasks = () => {
    queryClient.invalidateQueries({ queryKey: ['subtasks', task.id] })
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
    queryClient.invalidateQueries({ queryKey: ['stats'] })
  }

  const addSubtask = useMutation({
    mutationFn: (title: string) =>
      createTask({
        title,
        description: null,
        status: 'PENDING',
        priority: task.priority,
        recurrence: 'NONE',
        dueDate: null,
        remindAt: null,
        categoryId: task.categoryId,
        parentId: task.id,
      }),
    onSuccess: () => {
      invalidateSubtasks()
      setNewSubtask('')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const toggleSubtask = useMutation({
    mutationFn: (subtask: Task) =>
      changeTaskStatus(subtask.id, subtask.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED'),
    onSuccess: invalidateSubtasks,
    onError: (error) => toast.error(errorMessage(error)),
  })

  const removeSubtask = useMutation({
    mutationFn: (subtask: Task) => deleteTask(subtask.id),
    onSuccess: invalidateSubtasks,
    onError: (error) => toast.error(errorMessage(error)),
  })

  const completed = task.status === 'COMPLETED'
  const items = subtasks.data ?? []
  const doneCount = items.filter((item) => item.status === 'COMPLETED').length

  function onSubmitSubtask(event: FormEvent) {
    event.preventDefault()
    if (!newSubtask.trim()) return
    addSubtask.mutate(newSubtask.trim())
  }

  return (
    <div className="fixed inset-0 z-40">
      <div
        className="animate-fade absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={task.title}
        className="animate-drawer absolute inset-y-0 right-0 flex w-full flex-col bg-surface shadow-2xl ring-1 ring-line md:max-w-md md:rounded-l-3xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <span
            className={cn(
              'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
              statusStyles[task.status],
            )}
          >
            {STATUS_LABELS[task.status]}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task details"
            className="rounded-lg p-1.5 text-muted hover:bg-surface-muted hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <h2
            className={cn(
              'text-xl font-semibold tracking-tight text-fg',
              completed && 'text-muted line-through',
            )}
          >
            {task.title}
          </h2>

          {task.description ? (
            <p className="mt-3 text-sm whitespace-pre-line text-muted">{task.description}</p>
          ) : (
            <p className="mt-3 text-sm text-muted italic">No notes added.</p>
          )}

          <dl className="mt-6 divide-y divide-line border-y border-line">
            <MetaRow label="Priority">
              <span
                className={cn(
                  'inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset',
                  priorityStyles[task.priority],
                )}
              >
                {PRIORITY_LABELS[task.priority]}
              </span>
            </MetaRow>
            <MetaRow label="Category">
              {task.categoryName ? (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: task.categoryColor ?? '#94a3b8' }}
                  />
                  {task.categoryName}
                </span>
              ) : (
                <span className="text-muted">None</span>
              )}
            </MetaRow>
            <MetaRow label="Due">
              {task.dueDate ? formatDueDate(task.dueDate) : <span className="text-muted">—</span>}
            </MetaRow>
            {task.recurrence !== 'NONE' && (
              <MetaRow label="Repeats">
                <span className="inline-flex items-center gap-1.5 text-gold">
                  <Repeat className="size-3.5" />
                  {RECURRENCE_LABELS[task.recurrence]}
                </span>
              </MetaRow>
            )}
            {task.remindAt && (
              <MetaRow label="Remind">
                <span className="inline-flex items-center gap-1.5">
                  <Bell className="size-3.5 text-gold" />
                  {format(parseISO(task.remindAt), 'd MMM yyyy, HH:mm')}
                </span>
              </MetaRow>
            )}
            <MetaRow label="Created">
              {format(parseISO(task.createdAt), 'd MMM yyyy, HH:mm')}
            </MetaRow>
            <MetaRow label="Updated">
              {format(parseISO(task.updatedAt), 'd MMM yyyy, HH:mm')}
            </MetaRow>
            {task.completedAt && (
              <MetaRow label="Completed">
                {format(parseISO(task.completedAt), 'd MMM yyyy, HH:mm')}
              </MetaRow>
            )}
          </dl>

          {task.parentId === null && (
            <section className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">
                  Subtasks
                </h3>
                {items.length > 0 && (
                  <span className="text-[11px] font-medium text-muted tabular-nums">
                    {doneCount}/{items.length} done
                  </span>
                )}
              </div>

              {items.length > 0 && (
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-gold transition-all"
                    style={{ width: `${(doneCount / items.length) * 100}%` }}
                  />
                </div>
              )}

              <ul className="mt-3 divide-y divide-line">
                {items.map((subtask) => {
                  const isDone = subtask.status === 'COMPLETED'
                  return (
                    <li key={subtask.id} className="group flex items-center gap-2.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => toggleSubtask.mutate(subtask)}
                        aria-label={isDone ? `Reopen "${subtask.title}"` : `Complete "${subtask.title}"`}
                        aria-pressed={isDone}
                        className={cn(
                          'flex size-4.5 shrink-0 items-center justify-center rounded-[5px] border transition-colors',
                          isDone
                            ? 'border-gold bg-gold text-canvas'
                            : 'border-fg/25 hover:border-gold hover:bg-gold-soft',
                        )}
                      >
                        {isDone && <Check className="size-3" strokeWidth={3} />}
                      </button>
                      <span
                        className={cn(
                          'min-w-0 flex-1 truncate text-sm text-fg',
                          isDone && 'text-muted line-through',
                        )}
                      >
                        {subtask.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeSubtask.mutate(subtask)}
                        aria-label={`Delete subtask "${subtask.title}"`}
                        className="rounded-md p-1 text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  )
                })}
              </ul>

              {items.length === 0 && (
                <p className="mt-2 text-sm text-muted">Break this task into smaller steps.</p>
              )}

              <form onSubmit={onSubmitSubtask} className="mt-3 flex gap-2">
                <input
                  value={newSubtask}
                  onChange={(event) => setNewSubtask(event.target.value)}
                  placeholder="Add a subtask…"
                  aria-label="New subtask"
                  maxLength={200}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-sm text-fg placeholder:text-muted/60 focus:border-gold/50 focus:ring-2 focus:ring-gold/20 focus:outline-none"
                />
                <Button type="submit" size="sm" disabled={!newSubtask.trim() || addSubtask.isPending}>
                  <Plus className="size-3.5" />
                  Add
                </Button>
              </form>
            </section>
          )}
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button
            variant={completed ? 'secondary' : 'primary'}
            onClick={() => onToggle(task)}
            className="flex-1"
          >
            <CheckCircle2 className="size-4" />
            {completed ? 'Reopen' : 'Mark complete'}
          </Button>
          <Button variant="secondary" onClick={() => onEdit(task)} aria-label="Edit task">
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="secondary"
            onClick={() => onDelete(task)}
            aria-label="Delete task"
            className="text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
          >
            <Trash2 className="size-4" />
          </Button>
        </footer>
      </aside>
    </div>
  )
}
