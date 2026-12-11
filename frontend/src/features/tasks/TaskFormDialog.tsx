import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { DatePicker } from '../../components/ui/DatePicker'
import { Dropdown } from '../../components/ui/Dropdown'
import { Field, Input, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import {
  PRIORITY_LABELS,
  RECURRENCE_LABELS,
  STATUS_LABELS,
  type Category,
  type Recurrence,
  type Task,
  type TaskPayload,
  type TaskPriority,
  type TaskStatus,
} from './types'

type Props = {
  task?: Task
  categories: Category[]
  defaultCategoryId?: string
  defaultDueDate?: string
  pending: boolean
  error: string | null
  onClose: () => void
  onSubmit: (payload: TaskPayload) => void
}

const statusOptions: { value: TaskStatus; label: string; color: string }[] = [
  { value: 'PENDING', label: STATUS_LABELS.PENDING, color: '#71717a' },
  { value: 'IN_PROGRESS', label: STATUS_LABELS.IN_PROGRESS, color: '#f97316' },
  { value: 'COMPLETED', label: STATUS_LABELS.COMPLETED, color: '#34d399' },
]

const priorityOptions: { value: TaskPriority; label: string; color: string }[] = [
  { value: 'LOW', label: PRIORITY_LABELS.LOW, color: '#94a3b8' },
  { value: 'MEDIUM', label: PRIORITY_LABELS.MEDIUM, color: '#f59e0b' },
  { value: 'HIGH', label: PRIORITY_LABELS.HIGH, color: '#f97316' },
]

const recurrenceOptions: { value: Recurrence; label: string }[] = (
  Object.keys(RECURRENCE_LABELS) as Recurrence[]
).map((value) => ({ value, label: RECURRENCE_LABELS[value] }))

/** ISO instant -> value for <input type="datetime-local"> in the user's zone. */
function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

export function TaskFormDialog({
  task,
  categories,
  defaultCategoryId,
  defaultDueDate,
  pending,
  error,
  onClose,
  onSubmit,
}: Props) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'PENDING')
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'MEDIUM')
  const [recurrence, setRecurrence] = useState<Recurrence>(task?.recurrence ?? 'NONE')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? defaultDueDate ?? '')
  const [remindAt, setRemindAt] = useState(toLocalInput(task?.remindAt ?? null))
  const [categoryId, setCategoryId] = useState(task?.categoryId ?? defaultCategoryId ?? '')

  const isEdit = Boolean(task)

  const categoryOptions = [
    { value: '', label: 'No category' },
    ...categories.map((category) => ({
      value: category.id,
      label: category.name,
      color: category.color,
    })),
  ]

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return

    onSubmit({
      title: title.trim(),
      description: description.trim() ? description.trim() : null,
      status,
      priority,
      recurrence,
      dueDate: dueDate || null,
      remindAt: remindAt ? new Date(remindAt).toISOString() : null,
      categoryId: categoryId || null,
      parentId: task?.parentId ?? null,
    })
  }

  return (
    <Modal
      open
      title={isEdit ? 'Edit task' : 'New task'}
      description={isEdit ? undefined : 'Keep it small and specific.'}
      onClose={onClose}
      className="md:max-w-xl"
      footer={
        <>
          <Button variant="ghost" type="button" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" disabled={pending || !title.trim()}>
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-5">
        <Field label="Title" htmlFor="task-title">
          <Input
            id="task-title"
            autoFocus
            required
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs doing?"
            className="h-11 text-[15px]"
          />
        </Field>

        <Field label="Notes" htmlFor="task-description">
          <Textarea
            id="task-description"
            maxLength={5000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional details…"
            className="min-h-24 resize-none"
          />
        </Field>

        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">Status</p>
          <SegmentedControl
            value={status}
            options={statusOptions}
            onChange={setStatus}
            label="Task status"
          />
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">Priority</p>
          <SegmentedControl
            value={priority}
            options={priorityOptions}
            onChange={setPriority}
            label="Task priority"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted">Due date</p>
            <DatePicker
              value={dueDate || null}
              onChange={(value) => setDueDate(value ?? '')}
              label="Due date"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted">Category</p>
            <Dropdown
              value={categoryId}
              options={categoryOptions}
              onChange={setCategoryId}
              label="Task category"
              menuWidth={200}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted">Repeats</p>
            <Dropdown
              value={recurrence}
              options={recurrenceOptions}
              onChange={setRecurrence}
              label="Task recurrence"
              menuWidth={200}
            />
          </div>

          <Field label="Remind me" htmlFor="task-remind">
            <Input
              id="task-remind"
              type="datetime-local"
              value={remindAt}
              onChange={(event) => setRemindAt(event.target.value)}
            />
          </Field>
        </div>

        {error && (
          <p
            className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300"
            role="alert"
          >
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
