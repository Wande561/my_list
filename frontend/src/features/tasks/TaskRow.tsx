import { AlertCircle, CalendarDays, Check, Pencil, Trash2 } from 'lucide-react'
import { cn } from '../../lib/cn'
import { formatDueDate, isOverdue } from '../../lib/date'
import { PRIORITY_LABELS, type Task, type TaskPriority } from './types'

const priorityStyles: Record<TaskPriority, string> = {
  HIGH: 'bg-red-50 text-red-700 ring-red-600/15',
  MEDIUM: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  LOW: 'bg-slate-100 text-slate-600 ring-slate-500/10',
}

type Props = {
  task: Task
  busy?: boolean
  onToggle: (task: Task) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskRow({ task, busy, onToggle, onEdit, onDelete }: Props) {
  const completed = task.status === 'COMPLETED'
  const overdue = isOverdue(task.dueDate, task.status)

  return (
    <li className="group flex gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-slate-300">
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
            : 'border-slate-300 bg-white hover:border-brand-500 hover:bg-brand-50',
        )}
      >
        {completed && <Check className="size-3" strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              'text-sm font-medium break-words text-slate-900',
              completed && 'text-slate-400 line-through',
            )}
          >
            {task.title}
          </p>

          <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit "${task.title}"`}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <Pencil className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              aria-label={`Delete "${task.title}"`}
              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>

        {task.description && (
          <p
            className={cn(
              'mt-1 line-clamp-2 text-sm whitespace-pre-line text-slate-500',
              completed && 'text-slate-400',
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
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-500/10 ring-inset">
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: task.categoryColor ?? '#94a3b8' }}
              />
              {task.categoryName}
            </span>
          )}

          {task.status === 'IN_PROGRESS' && (
            <span className="inline-flex items-center rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-blue-600/15 ring-inset">
              In progress
            </span>
          )}

          {task.dueDate && (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                overdue ? 'bg-red-50 text-red-700' : 'text-slate-500',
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
