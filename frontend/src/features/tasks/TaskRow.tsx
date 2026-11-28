import { AlertCircle, CalendarDays, Check, Pencil, Trash2 } from 'lucide-react'
import { cn } from '../../lib/cn'
import { formatDueDate, isOverdue } from '../../lib/date'
import { PRIORITY_LABELS, type Task, type TaskPriority } from './types'

const priorityStyles: Record<TaskPriority, string> = {
  HIGH: 'bg-red-50 text-red-700 ring-red-600/15 dark:bg-red-500/10 dark:text-red-300',
  MEDIUM: 'bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-500/10 dark:text-amber-300',
  LOW: 'bg-surface-muted text-muted ring-line',
}

type Props = {
  task: Task
  busy?: boolean
  onOpen: (task: Task) => void
  onToggle: (task: Task) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskRow({ task, busy, onOpen, onToggle, onEdit, onDelete }: Props) {
  const completed = task.status === 'COMPLETED'
  const overdue = isOverdue(task.dueDate, task.status)

  return (
    <li className="group flex gap-3 rounded-xl border border-line bg-surface p-4 shadow-sm transition-colors hover:border-brand-300/70 dark:hover:border-brand-500/40">
      <button
        type="button"
        onClick={() => onToggle(task)}
        disabled={busy}
        aria-label={completed ? `Mark "${task.title}" as pending` : `Complete "${task.title}"`}
        aria-pressed={completed}
        className={cn(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-50',
          completed
            ? 'border-emerald-500 bg-emerald-500 text-white'
            : 'border-line bg-surface hover:border-brand-500 hover:bg-brand-soft',
        )}
      >
        {completed && <Check className="size-3" strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpen(task)}
            className="min-w-0 text-left"
            aria-label={`Open details for "${task.title}"`}
          >
            <p
              className={cn(
                'text-sm font-medium break-words text-fg',
                completed && 'text-muted line-through',
              )}
            >
              {task.title}
            </p>
          </button>

          <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit "${task.title}"`}
              className="rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-fg"
            >
              <Pencil className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              aria-label={`Delete "${task.title}"`}
              className="rounded-md p-1.5 text-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>

        {task.description && (
          <p
            className={cn(
              'mt-1 line-clamp-2 text-sm whitespace-pre-line text-muted',
              completed && 'text-muted/70',
            )}
          >
            {task.description}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              'inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset',
              priorityStyles[task.priority],
            )}
          >
            {PRIORITY_LABELS[task.priority]}
          </span>

          {task.categoryName && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-muted ring-1 ring-line ring-inset">
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: task.categoryColor ?? '#94a3b8' }}
              />
              {task.categoryName}
            </span>
          )}

          {task.status === 'IN_PROGRESS' && (
            <span className="inline-flex items-center rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-blue-600/15 ring-inset dark:bg-blue-500/10 dark:text-blue-300">
              In progress
            </span>
          )}

          {task.dueDate && (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                overdue
                  ? 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'
                  : 'text-muted',
              )}
            >
              {overdue ? <AlertCircle className="size-3" /> : <CalendarDays className="size-3" />}
              {formatDueDate(task.dueDate)}
            </span>
          )}
        </div>
      </div>
    </li>
  )
}
