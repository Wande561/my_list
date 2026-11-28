import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type Category,
  type Task,
  type TaskPayload,
  type TaskPriority,
  type TaskStatus,
} from './types'

type Props = {
  task?: Task
  categories: Category[]
  defaultCategoryId?: string
  pending: boolean
  error: string | null
  onClose: () => void
  onSubmit: (payload: TaskPayload) => void
}

export function TaskFormDialog({
  task,
  categories,
  defaultCategoryId,
  pending,
  error,
  onClose,
  onSubmit,
}: Props) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'PENDING')
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'MEDIUM')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '')
  const [categoryId, setCategoryId] = useState(task?.categoryId ?? defaultCategoryId ?? '')

  const isEdit = Boolean(task)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return

    onSubmit({
      title: title.trim(),
      description: description.trim() ? description.trim() : null,
      status,
      priority,
      dueDate: dueDate || null,
      categoryId: categoryId || null,
    })
  }

  return (
    <Modal
      open
      title={isEdit ? 'Edit task' : 'New task'}
      description={isEdit ? undefined : 'Keep it small and specific.'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" disabled={pending || !title.trim()}>
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label="Title" htmlFor="task-title">
          <Input
            id="task-title"
            autoFocus
            required
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs doing?"
          />
        </Field>

        <Field label="Notes" htmlFor="task-description">
          <Textarea
            id="task-description"
            maxLength={5000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional details…"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Status" htmlFor="task-status">
            <Select
              id="task-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as TaskStatus)}
            >
              {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Priority" htmlFor="task-priority">
            <Select
              id="task-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value as TaskPriority)}
            >
              {(Object.keys(PRIORITY_LABELS) as TaskPriority[]).map((value) => (
                <option key={value} value={value}>
                  {PRIORITY_LABELS[value]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Due date" htmlFor="task-due-date">
            <Input
              id="task-due-date"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </Field>

          <Field label="Category" htmlFor="task-category">
            <Select
              id="task-category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
