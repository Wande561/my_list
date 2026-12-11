import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowUpRight, Bell, CalendarDays, Check, GripVertical, Pencil, Repeat, Trash2 } from 'lucide-react'
import { cn } from '../../lib/cn'
import { formatDueDate, isOverdue } from '../../lib/date'
import { PRIORITY_LABELS, RECURRENCE_LABELS, type Task, type TaskPriority, type TaskStatus } from './types'

const priorityStyles: Record<TaskPriority, string> = {
  HIGH: 'bg-brand-soft text-brand-soft-fg ring-brand-500/25',
  MEDIUM: 'bg-amber-400/10 text-amber-700 ring-amber-500/25 dark:text-amber-300',
  LOW: 'bg-surface-muted text-muted ring-line',
}

const statusStyles: Record<TaskStatus, { dot: string; text: string }> = {
  PENDING: { dot: 'bg-muted/70', text: 'text-muted' },
  IN_PROGRESS: { dot: 'bg-brand-500', text: 'text-brand-soft-fg' },
  COMPLETED: { dot: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-300' },
}

const statusLabels: Record<TaskStatus, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
}

type Props = {
  task: Task
  busy?: boolean
  draggable?: boolean
  selectMode?: boolean
  selected?: boolean
  onSelect?: (task: Task) => void
  onOpen: (task: Task) => void
  onToggle: (task: Task) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskRow({ task, busy, draggable, selectMode, selected, onSelect, onOpen, onToggle, onEdit, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: !draggable,
  })
  const completed = task.status === 'COMPLETED'
  const overdue = isOverdue(task.dueDate, task.status)
  const status = statusStyles[task.status]

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group relative flex h-full flex-col rounded-2xl border border-line bg-surface p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-500/40 hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/30',
        isDragging && 'z-10 border-gold/50 opacity-60 shadow-xl',
        selected && 'border-gold/60 bg-gold-soft/20',
      )}
    >
      <div className="flex items-start gap-3">
        {selectMode && (
          <button
            type="button"
            onClick={() => onSelect?.(task)}
            aria-label={selected ? `Deselect "${task.title}"` : `Select "${task.title}"`}
            aria-pressed={selected}
            className={cn(
              'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors',
              selected
                ? 'border-gold bg-gold text-canvas'
                : 'border-fg/25 bg-surface hover:border-gold hover:bg-gold-soft',
            )}
          >
            {selected && <Check className="size-3" strokeWidth={3} />}
          </button>
        )}

        {!selectMode && (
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
        )}

        <button
          type="button"
          onClick={() => onOpen(task)}
          className="min-w-0 flex-1 text-left"
          aria-label={`Open details for "${task.title}"`}
        >
          <h3
            className={cn(
              'text-sm leading-snug font-semibold break-words text-fg',
              completed && 'text-muted line-through',
            )}
          >
            {task.title}
          </h3>
          {task.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed whitespace-pre-line text-muted">
              {task.description}
            </p>
          )}
        </button>

        <button
          type="button"
          onClick={() => onOpen(task)}
          aria-label={`Expand "${task.title}"`}
          className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-brand-500/50 hover:bg-brand-soft hover:text-brand-soft-fg"
        >
          <ArrowUpRight className="size-4" />
        </button>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
        <span
          className={cn(
            'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
            priorityStyles[task.priority],
          )}
        >
          {PRIORITY_LABELS[task.priority]}
        </span>

        {task.categoryName && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted">
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: task.categoryColor ?? '#9ca3af' }}
            />
            {task.categoryName}
          </span>
        )}

        {task.recurrence !== 'NONE' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted">
            <Repeat className="size-3" />
            {RECURRENCE_LABELS[task.recurrence]}
          </span>
        )}

        {task.remindAt && (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted"
            title={`Reminder ${new Date(task.remindAt).toLocaleString()}`}
          >
            <Bell className="size-3" />
          </span>
        )}

        {task.dueDate && (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
              overdue ? 'bg-red-500/10 text-red-600 dark:text-red-300' : 'text-muted',
            )}
          >
            <CalendarDays className="size-3" />
            {formatDueDate(task.dueDate)}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
        <div className="flex items-center gap-1.5">
          {draggable && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`Reorder "${task.title}"`}
              className="-ml-1 flex size-6 cursor-grab touch-none items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-fg active:cursor-grabbing"
            >
              <GripVertical className="size-3.5" />
            </button>
          )}
          <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium', status.text)}>
            <span className={cn('size-1.5 rounded-full', status.dot)} />
            {statusLabels[task.status]}
          </span>
        </div>

        <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit "${task.title}"`}
            className="flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-fg"
          >
            <Pencil className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={`Delete "${task.title}"`}
            className="flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    </li>
  )
}
